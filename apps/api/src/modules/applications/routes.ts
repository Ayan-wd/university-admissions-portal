import {
  Router,
  type Response,
  type RequestHandler,
  type ErrorRequestHandler,
} from "express";
import { Prisma, type Application, type User } from "@prisma/client";
import { z } from "zod";
import { db } from "../../config/db.js";
import { details, edit, filters, invalid, review } from "./input.js";

export const applications = Router();
const missing = { code: "NOT_FOUND", message: "Application not found." };
function scope(user: Pick<User, "role" | "id">) {
  return user.role === "ADMIN" ? {} : { agentId: user.id };
}
function record(row: Application) {
  return { ...row, dateOfBirth: row.dateOfBirth.toISOString().slice(0, 10) };
}
function only(role: User["role"]): RequestHandler {
  return (_req, res, next) => {
    if (res.locals.user.role !== role)
      return res
        .status(403)
        .json({ code: "FORBIDDEN", message: "This action is not allowed." });
    next();
  };
}
applications.param("id", (_req, res, next, value) => {
  if (!z.uuid().safeParse(value).success)
    return res
      .status(400)
      .json({ code: "INVALID_INPUT", message: "Invalid application ID." });
  next();
});

applications.post("/", only("AGENT"), async (req, res) => {
  const input = details.safeParse(req.body);
  if (!input.success) return res.status(400).json(invalid(input.error));
  const row = await db.application.create({
    data: { ...input.data, agentId: res.locals.user.id },
  });
  res.status(201).json(record(row));
});

applications.get("/", async (req, res) => {
  const input = filters.safeParse(req.query);
  if (!input.success) return res.status(400).json(invalid(input.error));
  const { page, pageSize, status } = input.data;
  const user = res.locals.user;
  const admin = user.role === "ADMIN";
  const owner = admin
    ? Prisma.empty
    : Prisma.sql`AND a."agentId" = ${user.id}::uuid`;
  const filter = status
    ? Prisma.sql`AND a.status = ${status}::"ReviewStatus"`
    : Prisma.empty;
  // One snapshot and one round trip. Count separately so an empty page still has a total.
  const rows = await db.$queryRaw<{ total: number; id: string | null }[]>`
    SELECT totals.total, page.*
    FROM (SELECT COUNT(*)::int AS total FROM "Application" a WHERE true ${owner} ${filter}) totals
    LEFT JOIN (
      SELECT a.id, a."firstName", a."lastName", a."updatedAt", a.status, a.version, a."createdAt",
        json_build_object('name', p.name) AS program,
        json_build_object('name', i.name) AS intake
        ${admin ? Prisma.sql`, json_build_object('name', u.name) AS agent` : Prisma.empty}
      FROM "Application" a
      JOIN "Program" p ON p.id = a."programId"
      JOIN "Intake" i ON i.id = a."intakeId"
      ${admin ? Prisma.sql`JOIN "User" u ON u.id = a."agentId"` : Prisma.empty}
      WHERE true ${owner} ${filter}
      ORDER BY a."createdAt" DESC, a.id DESC
      LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}
    ) page ON true
    ORDER BY page."createdAt" DESC, page.id DESC`;
  let total = 0;
  const items = [];
  for (const { total: count, ...item } of rows) {
    total = count;
    if (item.id) items.push(item);
  }
  res.json({ items, total, page, pageSize });
});

applications.get("/:id", async (req, res) => {
  const row = await db.application.findUnique({
    where: { id: req.params.id, ...scope(res.locals.user) },
  });
  if (!row) return res.status(404).json(missing);
  res.json(record(row));
});

async function update(
  res: Response,
  id: string,
  input: z.infer<typeof edit> | z.infer<typeof review>,
) {
  const { version, ...changes } = input;
  const where = { id, ...scope(res.locals.user) };
  // Ownership and version must be checked in the same write.
  const [row] = await db.application.updateManyAndReturn({
    where: { ...where, version },
    data: { ...changes, version: { increment: 1 } },
  });
  if (row) return res.json(record(row));
  const accessible = await db.application.findUnique({
    where,
    select: { id: true },
  });
  if (!accessible) return res.status(404).json(missing);
  res.status(409).json({
    code: "VERSION_CONFLICT",
    message: "This application changed. Reload before saving.",
  });
}
applications.patch("/:id", async (req, res) => {
  const input = edit.safeParse(req.body);
  if (!input.success) return res.status(400).json(invalid(input.error));
  await update(res, req.params.id, input.data);
});
applications.patch<{ id: string }>(
  "/:id/status",
  only("ADMIN"),
  async (req, res) => {
    const input = review.safeParse(req.body);
    if (!input.success) return res.status(400).json(invalid(input.error));
    await update(res, req.params.id, input.data);
  },
);
applications.delete<{ id: string }>("/:id", only("ADMIN"), async (req, res) => {
  const { count } = await db.application.deleteMany({
    where: { id: req.params.id },
  });
  if (!count) return res.status(404).json(missing);
  res.sendStatus(204);
});

const catalogError: ErrorRequestHandler = (error, _req, res, next) => {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== "P2003"
  )
    return next(error);
  const field = String(
    error.meta?.constraint ?? error.meta?.field_name,
  ).includes("intakeId")
    ? "intakeId"
    : "programId";
  res.status(400).json({
    code: "INVALID_INPUT",
    message: "Invalid catalog selection.",
    fieldErrors: { [field]: ["Choose an available option."] },
  });
};
applications.use(catalogError);
