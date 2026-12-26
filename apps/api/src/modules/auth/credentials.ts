import { randomBytes } from "node:crypto";
import argon2 from "argon2";
import { z } from "zod";
import { db } from "../../config/db.js";

export const loginInput = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).email(),
  password: z.string().min(1).max(256),
});
export const signupInput = loginInput.extend({
  name: z.string().trim().min(1).max(120),
  password: loginInput.shape.password.min(12),
});

function hash(password: string) {
  return argon2.hash(password, { type: argon2.argon2id });
}

export async function createAccount(
  { name, email, password }: z.infer<typeof signupInput>,
  role: "AGENT" | "ADMIN",
) {
  const passwordHash = await hash(password);
  return db.user.createMany({
    data: [{ name, email, passwordHash, role }],
    skipDuplicates: true,
  });
}

const dummy = hash(randomBytes(32).toString("hex"));
export async function authenticate(
  { email, password }: z.infer<typeof loginInput>,
  role: "AGENT" | "ADMIN",
) {
  const user = await db.user.findUnique({ where: { email } });
  const valid = await argon2.verify(
    user?.passwordHash ?? (await dummy),
    password,
  );
  if (!valid || user?.role !== role) return null;
  return { id: user.id, name: user.name, role: user.role };
}
