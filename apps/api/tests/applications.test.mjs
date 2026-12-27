import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { once } from "node:events";
import { db } from "../dist/config/db.js";

const origin = (process.env.WEB_ORIGIN = "https://portal.example");
const { default: app } = await import("../dist/app.js");

test("application permissions, filtering, validation and concurrent writes", async (t) => {
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port + "/api/";
  const ids = [];
  t.after(async () => {
    server.close();
    await db.application.deleteMany({ where: { agentId: { in: ids } } });
    await db.user.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  });
  async function account(name, role) {
    const token = randomUUID();
    const user = await db.user.create({
      data: {
        name,
        role,
        email: randomUUID() + "@example.invalid",
        passwordHash: "unusable",
        sessions: {
          create: {
            tokenDigest: createHash("sha256").update(token).digest("hex"),
            expiresAt: new Date(Date.now() + 600000),
          },
        },
      },
    });
    ids.push(user.id);
    return { id: user.id, cookie: "admissions_session=" + token };
  }
  const a = await account("Agent A", "AGENT"),
    b = await account("Agent B", "AGENT"),
    admin = await account("Reviewer", "ADMIN");
  async function call(user, method, path, status, body) {
    const response = await fetch(
      root + (path === "catalog" ? path : "applications" + path),
      {
        method,
        headers: {
          origin,
          cookie: user?.cookie ?? "",
          "content-type": "application/json",
        },
        body: JSON.stringify(body),
      },
    );
    assert.equal(response.headers.get("cache-control"), "no-store");
    const data = response.status === 204 ? null : await response.json();
    if (status === null) return { status: response.status, data };
    assert.equal(
      response.status,
      status,
      method + " " + path + " " + JSON.stringify(data),
    );
    if (status >= 400) assert.ok(data.code && data.message);
    return data;
  }
  await call(null, "GET", "catalog", 401);
  await call(null, "GET", "", 401);
  const { programs, intakes } = await call(a, "GET", "catalog", 200);
  const form = {
    firstName: "  Zoë  ",
    lastName: "O'Brien-Smith",
    email: "student@example.invalid",
    dateOfBirth: "2000-02-29",
    previousQualification: "Diploma",
    programId: programs[0].id,
    intakeId: intakes[0].id,
    phone: "+1 (202) 555-0100",
    notes: "Private details",
  };
  await call(admin, "POST", "", 403, form);
  assert.ok((await call(a, "POST", "", 400, {})).fieldErrors.firstName);
  for (const bad of [
    { role: "ADMIN" },
    { agentId: b.id },
    { status: "APPROVED" },
    { version: 1 },
    { createdAt: "x" },
    { firstName: " " },
    { email: "invalid" },
    { phone: undefined },
    { phone: null },
    { phone: "  " },
    { phone: "abc" },
    { notes: "a".repeat(2001) },
    { dateOfBirth: "2001-02-29" },
    { dateOfBirth: "2999-01-01" },
  ])
    await call(a, "POST", "", 400, { ...form, ...bad });
  for (const field of ["programId", "intakeId"]) {
    const error = await call(a, "POST", "", 400, {
      ...form,
      [field]: 2147483647,
    });
    assert.ok(error.fieldErrors[field], JSON.stringify(error));
  }
  const row = await call(a, "POST", "", 201, form);
  assert.equal(row.agentId, a.id);
  assert.equal(row.firstName, "Zoë");
  assert.equal(row.dateOfBirth, form.dateOfBirth);
  assert.equal(row.status, "SUBMITTED");
  assert.equal(row.version, 1);
  const path = "/" + row.id;
  await call(a, "PATCH", path, 400, { version: 1, phone: "" });
  const other = await call(b, "POST", "", 201, form);
  await call(null, "GET", path, 401);
  await call(b, "GET", path, 404);
  await call(b, "PATCH", path, 404, { version: 1, notes: "changed" });
  await call(a, "DELETE", path, 403);
  await call(a, "PATCH", path + "/status", 403, {
    version: 1,
    status: "APPROVED",
  });
  for (const extra of [
    { status: "APPROVED" },
    { agentId: b.id },
    { role: "ADMIN" },
    { updatedAt: "x" },
  ])
    await call(a, "PATCH", path, 400, {
      version: 1,
      notes: "invalid",
      ...extra,
    });
  await call(admin, "PATCH", path + "/status", 400, {
    version: 1,
    status: "INVALID",
  });
  await call(admin, "PATCH", path + "/status", 400, {
    version: 1,
    status: "APPROVED",
    notes: "x",
  });
  await call(a, "PATCH", path, 400, { notes: "missing version" });
  await call(a, "PATCH", path, 400, { version: 1 });
  assert.deepEqual(await call(admin, "GET", path, 200), row);
  const list = await call(a, "GET", "", 200);
  assert.equal(list.total, 1);
  assert.equal(list.pageSize, 20);
  const emptyPage = await call(a, "GET", "?page=2&status=SUBMITTED", 200);
  assert.equal(emptyPage.total, 1);
  assert.deepEqual(emptyPage.items, []);
  assert.equal(list.items[0].id, row.id);
  assert.equal(list.items[0].updatedAt, row.updatedAt);
  assert.ok(!("email" in list.items[0]));
  assert.equal(list.items[0].program.name, programs[0].name);
  assert.equal(list.items[0].intake.name, intakes[0].name);
  assert.ok(!("notes" in list.items[0]) && !("agent" in list.items[0]));
  for (const query of [
    "?page=0",
    "?pageSize=51",
    "?status=BAD",
    "?agentId=" + b.id,
  ])
    await call(a, "GET", query, 400);
  const all = await call(admin, "GET", "?pageSize=50", 200);
  assert.ok(
    all.items.some((x) => x.id === other.id && x.agent.name === "Agent B"),
  );
  assert.ok(
    all.items.some((x) => x.id === row.id && x.agent.name === "Agent A"),
  );
  const second = await call(admin, "GET", "?pageSize=1&page=2", 200);
  assert.equal(second.total, all.total);
  assert.equal(second.items[0].id, all.items[1].id);
  const approved = await call(admin, "PATCH", path + "/status", 200, {
    version: 1,
    status: "APPROVED",
  });
  assert.equal(approved.version, 2);
  assert.equal((await call(a, "GET", "?status=APPROVED", 200)).total, 1);
  assert.equal((await call(b, "GET", "?status=APPROVED", 200)).total, 0);
  await call(admin, "PATCH", path + "/status", 409, {
    version: 1,
    status: "REJECTED",
  });
  const edited = await call(a, "PATCH", path, 200, { version: 2, notes: null });
  assert.equal(edited.agentId, a.id);
  assert.equal(edited.status, "APPROVED");
  assert.equal(edited.notes, null);
  const results = await Promise.all(
    [a, admin].map((user, i) =>
      call(user, "PATCH", path, null, { version: 3, notes: "change " + i }),
    ),
  );
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  const saved = await call(a, "GET", path, 200);
  assert.equal(saved.version, 4);
  assert.deepEqual(saved, results.find((r) => r.status === 200).data);
  await call(admin, "PATCH", path, 200, { version: 4, lastName: "Updated" });
  assert.equal((await call(a, "GET", path, 200)).lastName, "Updated");
  await call(admin, "DELETE", path, 204);
  await call(a, "GET", path, 404);
  await call(admin, "DELETE", path, 404);
  assert.equal((await call(a, "GET", "", 200)).total, 0);
  assert.ok(
    !(await call(admin, "GET", "", 200)).items.some(
      (item) => item.id === row.id,
    ),
  );
});

test("request logs contain only timing, method, status and route template", async (t) => {
  const log = t.mock.method(console, "info", () => {});
  const server = app.listen(0, "127.0.0.1");
  t.after(() => server.close());
  await once(server, "listening");
  const response = await fetch(
    "http://127.0.0.1:" + server.address().port + "/api/health?name=synthetic",
    { headers: { cookie: "example=synthetic" } },
  );
  assert.equal(response.status, 200);
  const entry = JSON.parse(log.mock.calls[0].arguments[0]);
  assert.ok(entry.ms >= 0);
  assert.deepEqual(entry, {
    method: "GET",
    route: "/api/health",
    status: 200,
    ms: entry.ms,
  });
});
