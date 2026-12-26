import { db } from "../dist/config/db.js";
import {
  signupInput,
  createAccount,
} from "../dist/modules/auth/credentials.js";
import { text } from "node:stream/consumers";

try {
  if (process.stdin.isTTY) throw new Error();
  const [name, email] = process.argv.slice(2);
  const password = (await text(process.stdin)).replace(/\r?\n$/, "");
  const input = signupInput.parse({ name, email, password });
  const result = await createAccount(input, "ADMIN");
  if (!result.count) throw new Error();
  console.log("Administrator created.");
} catch {
  console.error(
    "Admin creation failed. Check inputs, email availability and database access.",
  );
  process.exitCode = 1;
} finally {
  await db.$disconnect();
}
