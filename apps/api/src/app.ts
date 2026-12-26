import { auth } from "./modules/auth/routes.js";
import { applications } from "./modules/applications/routes.js";
import { catalog } from "./modules/catalog/routes.js";
import { checkOrigin, requireSession } from "./modules/auth/session.js";
import type { ErrorRequestHandler } from "express";
import express from "express";
const app = express();
app.use((req, res, next) => {
  const start = performance.now();
  res.once("finish", () => {
    const route = req.route?.path;
    console.info(
      JSON.stringify({
        method: req.method,
        route: route ? req.baseUrl + route : "unmatched",
        status: res.statusCode,
        ms: Number((performance.now() - start).toFixed(2)),
      }),
    );
  });
  next();
});
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

if (process.env.TRUSTED_PROXY)
  app.set("trust proxy", process.env.TRUSTED_PROXY);
app.use("/api/auth", checkOrigin, express.json({ limit: "8kb" }), auth);
app.use("/api/catalog", checkOrigin, requireSession, catalog);
app.use(
  "/api/applications",
  checkOrigin,
  requireSession,
  express.json({ limit: "32kb" }),
  applications,
);
const errors: ErrorRequestHandler = (error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.status >= 400 && error.status < 500) {
    res
      .status(400)
      .json({ code: "INVALID_INPUT", message: "Invalid request body." });
    return;
  }
  res.status(500).json({ code: "INTERNAL_ERROR", message: "Request failed." });
};
app.use(errors);
export default app;
