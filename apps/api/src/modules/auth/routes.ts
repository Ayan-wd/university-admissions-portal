import { Router, type Response } from "express";
import {
  signupInput,
  loginInput,
  createAccount,
  authenticate,
} from "./credentials.js";
import { startSession, requireSession, logout } from "./session.js";
import { overLimit } from "./limits.js";

export const auth = Router();
function limited(res: Response) {
  res.status(429).json({
    code: "RATE_LIMITED",
    message: "Too many attempts. Try again later.",
  });
}
const invalid = {
  code: "INVALID_INPUT",
  message: "Check the submitted fields.",
};

auth.post("/agents/signup", async (req, res) => {
  if (await overLimit("signup:" + req.ip, 10)) return limited(res);
  const input = signupInput.safeParse(req.body);
  if (!input.success) return res.status(400).json(invalid);
  await createAccount(input.data, "AGENT");
  res.json({ message: "Continue to agent sign-in." });
});

for (const [path, role] of [
  ["/agents/login", "AGENT"],
  ["/admin/login", "ADMIN"],
] as const) {
  auth.post(path, async (req, res) => {
    if (await overLimit("login:" + req.ip, 40)) return limited(res);
    const input = loginInput.safeParse(req.body);
    if (!input.success) return res.status(400).json(invalid);
    if (await overLimit("account:" + input.data.email, 10)) return limited(res);
    const user = await authenticate(input.data, role);
    if (!user)
      return res.status(401).json({
        code: "INVALID_CREDENTIALS",
        message: "Invalid email or password.",
      });
    await startSession(res, user.id);
    res.json(user);
  });
}
auth.get("/me", requireSession, (_req, res) => res.json(res.locals.user));
auth.post("/logout", logout);
