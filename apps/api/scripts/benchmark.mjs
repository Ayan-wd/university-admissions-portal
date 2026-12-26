import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { once } from "node:events";
import { performance } from "node:perf_hooks";

assert.ok(
  URL.canParse(process.env.DATABASE_URL),
  "Set DATABASE_URL to the isolated local benchmark database",
);
const url = new URL(process.env.DATABASE_URL);
assert.equal(url.hostname, "127.0.0.1");
assert.equal(url.pathname, "/admissions_bench");
assert.equal(url.search, "?connection_limit=5");
process.env.NODE_ENV = "benchmark";
const { db } = await import("../dist/config/db.js");
const { default: app } = await import("../dist/app.js");
const agents = Array.from({ length: 100 }, (_, i) => ({
  id: randomUUID(),
  name: "Agent " + i,
  email: randomUUID() + "@example.invalid",
  role: "AGENT",
  passwordHash: "unusable",
}));
const admin = {
  ...agents[0],
  id: randomUUID(),
  email: randomUUID() + "@example.invalid",
  role: "ADMIN",
};
const users = [...agents, admin];
const queries = [];
db.$on("query", ({ query, duration }) => queries.push({ query, duration }));
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const endpoint =
  "http://127.0.0.1:" + server.address().port + "/api/applications?pageSize=";

async function plans() {
  // Compare the same rows without modifying permanent indexes.
  await db.$transaction(
    async (tx) => {
      await tx.$executeRaw`CREATE TEMP TABLE sample ON COMMIT DROP AS SELECT * FROM "Application"`;
      await tx.$executeRaw`ANALYZE sample`;
      for (const indexed of [false, true]) {
        if (indexed) {
          await tx.$executeRaw`CREATE INDEX sample_agent ON sample ("agentId","createdAt",id)`;
          await tx.$executeRaw`CREATE INDEX sample_admin ON sample ("createdAt",id)`;
        }
        for (const role of ["admin", "agent"]) {
          const result =
            role === "admin"
              ? await tx.$queryRaw`EXPLAIN (ANALYZE,BUFFERS) SELECT id,"firstName","lastName","agentId","programId","intakeId",status,version,"createdAt","updatedAt" FROM sample ORDER BY "createdAt" DESC,id DESC LIMIT 50`
              : await tx.$queryRaw`EXPLAIN (ANALYZE,BUFFERS) SELECT id,"firstName","lastName","agentId","programId","intakeId",status,version,"createdAt","updatedAt" FROM sample WHERE "agentId"=${agents[0].id}::uuid ORDER BY "createdAt" DESC,id DESC LIMIT 50`;
          console.log(
            role,
            indexed ? "indexed" : "baseline",
            result.map((r) => r["QUERY PLAN"]).join("\n"),
          );
        }
      }
    },
    { timeout: 30000 },
  );
}

async function session(user) {
  const token = randomUUID();
  await db.session.create({
    data: {
      userId: user.id,
      tokenDigest: createHash("sha256").update(token).digest("hex"),
      expiresAt: new Date(Date.now() + 600000),
    },
  });
  return { cookie: "admissions_session=" + token };
}
async function list(headers, size) {
  const start = performance.now();
  const response = await fetch(endpoint + size, { headers });
  const body = await response.text();
  const ms = performance.now() - start;
  assert.equal(response.status, 200);
  assert.equal(JSON.parse(body).items.length, size);
  return { ms, bytes: Buffer.byteLength(body) };
}
function percentile(samples, p) {
  return samples
    .sort((a, b) => a - b)
    [Math.ceil(samples.length * p) - 1].toFixed(2);
}
async function measure(user) {
  const headers = await session(user);
  let baseline;
  for (const size of [10, 50]) {
    for (let i = 0; i < 5; i++) await list(headers, size);
    const times = [],
      sql = [];
    let bytes;
    for (let i = 0; i < 50; i++) {
      queries.length = 0;
      const result = await list(headers, size);
      times.push(result.ms);
      bytes = result.bytes;
      const reads = queries.filter((q) => q.query.startsWith("SELECT"));
      const count = reads.filter((q) => q.query.includes("COUNT(")).length;
      const auth = reads.findIndex((q) =>
        q.query.includes('FROM "public"."Application"'),
      );
      assert.equal(auth, 2);
      assert.equal(count, 1);
      const counts = {
        auth,
        list: 1,
        relations: reads.length - auth - count - 1,
        count,
        other: queries.length - reads.length,
      };
      assert.equal(counts.relations, user.role === "ADMIN" ? 3 : 2);
      baseline ??= counts;
      assert.deepEqual(counts, baseline);
      sql.push(reads.reduce((sum, q) => sum + q.duration, 0));
    }
    console.log(
      JSON.stringify({
        role: user.role,
        size,
        bytes,
        ...baseline,
        median: percentile(times, 0.5),
        p95: percentile(times, 0.95),
        sqlMedian: percentile(sql, 0.5),
        sqlP95: percentile(sql, 0.95),
      }),
    );
  }
  const burst = Promise.all(
    Array.from({ length: 10 }, () => list(headers, 50)),
  );
  await new Promise((resolve) => setTimeout(resolve, 5));
  const [{ connections }] =
    await db.$queryRaw`SELECT count(*)::int AS connections FROM pg_stat_activity WHERE datname=current_database() AND backend_type='client backend'`;
  await burst;
  assert.ok(connections <= 5);
  console.log(user.role, "open database connections during burst", connections);
}

try {
  assert.equal(
    await db.user.count(),
    0,
    "Use a dedicated empty benchmark database",
  );
  const programs = await db.program.findMany({ orderBy: { code: "asc" } });
  const intakes = await db.intake.findMany({ orderBy: { code: "asc" } });
  assert.equal(programs.length, 3);
  assert.equal(intakes.length, 2);
  await db.user.createMany({ data: users });
  for (let batch = 0; batch < 20; batch++) {
    await db.application.createMany({
      data: Array.from({ length: 1000 }, (_, i) => {
        const n = batch * 1000 + i;
        return {
          agentId: agents[n % 100].id,
          firstName: "Student",
          lastName: String(n),
          email: "student" + n + "@example.invalid",
          dateOfBirth: new Date("2000-01-01"),
          previousQualification: "Diploma",
          programId: programs[n % 3].id,
          intakeId: intakes[Math.floor(n / 100) % 2].id,
          status: ["SUBMITTED", "UNDER_REVIEW", "APPROVED", "REJECTED"][
            Math.floor(n / 100) % 4
          ],
          createdAt: new Date(1700000000000 + n * 1000),
        };
      }),
    });
  }
  await db.$executeRaw`ANALYZE "Application"`;
  await plans();
  await measure(admin);
  await measure(agents[0]);
} finally {
  server.close();
  const ids = users.map((u) => u.id);
  await db.application.deleteMany({ where: { agentId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.$disconnect();
}
