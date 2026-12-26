import { Router } from "express";
import { db } from "../../config/db.js";
export const catalog = Router();
catalog.get("/", async (_req, res) => {
  const query = {
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  } as const;
  const [programs, intakes] = await Promise.all([
    db.program.findMany(query),
    db.intake.findMany(query),
  ]);
  res.json({ programs, intakes });
});
