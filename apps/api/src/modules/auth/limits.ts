import { createHash } from "node:crypto";
import { db } from "../../config/db.js";

export async function overLimit(bucket: string, maximum: number) {
  const key = createHash("sha256").update(bucket).digest("hex");
  // Increment and reset expired windows atomically across API instances.
  const [row] = await db.$queryRaw<{ hits: number }[]>`
 INSERT INTO "AuthLimit" ("key", "hits", "expiresAt")
 VALUES (${key}, 1, now() + interval '15 minutes')
 ON CONFLICT ("key") DO UPDATE SET
 "hits" = CASE WHEN "AuthLimit"."expiresAt" <= now() THEN 1 ELSE "AuthLimit"."hits"+1 END,
 "expiresAt" = CASE WHEN "AuthLimit"."expiresAt" <= now() THEN EXCLUDED."expiresAt" ELSE "AuthLimit"."expiresAt" END
 RETURNING "hits"`;
  if (row.hits === 1)
    await db.authLimit.deleteMany({
      where: { expiresAt: { lte: new Date() } },
    });
  return row.hits > maximum;
}
