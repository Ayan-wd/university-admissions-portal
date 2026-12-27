import type { User } from "@prisma/client";
import { createHash, randomBytes } from "node:crypto";
import { parseCookie } from "cookie";
import type { Request, Response, NextFunction, CookieOptions } from "express";
import { db } from "../../config/db.js";

const origin =
  process.env.WEB_ORIGIN ??
  (process.env.NODE_ENV === "production" ? "" : "http://localhost:3000");
if (!/^https?:\/\//.test(origin) || new URL(origin).origin !== origin)
  throw new Error("Set WEB_ORIGIN to the exact web origin");
const options: CookieOptions = {
  httpOnly: true,
  secure: origin.startsWith("https:"),
  sameSite: "lax",
  path: "/",
};
const cookie = "admissions_session";

export function checkOrigin(req: Request, res: Response, next: NextFunction) {
  res.set("Cache-Control", "no-store");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.get("origin") !== origin
  ) {
    res.status(403).json({
      code: "INVALID_ORIGIN",
      message: "Request origin is not allowed.",
    });
    return;
  }
  next();
}

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
function currentDigest(req: Request) {
  const token = parseCookie(req.headers.cookie ?? "")[cookie];
  return token ? digest(token) : undefined;
}

export async function startSession(res: Response, userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  await db.session.create({
    data: { tokenDigest: digest(token), userId, expiresAt },
  });
  res.cookie(cookie, token, { ...options, expires: expiresAt });
}

export async function requireSession(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const tokenDigest = currentDigest(req);
  const [user] = tokenDigest
    ? await db.$queryRaw<Pick<User, "id" | "name" | "role">[]>`
      SELECT u.id, u.name, u.role
      FROM "Session" s JOIN "User" u ON u.id = s."userId"
      WHERE s."tokenDigest" = ${tokenDigest} AND s."expiresAt" > now()`
    : [];
  if (!user) {
    res
      .status(401)
      .json({ code: "UNAUTHENTICATED", message: "Sign in to continue." });
    return;
  }
  res.locals.user = user;
  next();
}

export async function logout(req: Request, res: Response) {
  const tokenDigest = currentDigest(req);
  if (tokenDigest) await db.session.deleteMany({ where: { tokenDigest } });
  res.clearCookie(cookie, options).sendStatus(204);
}
