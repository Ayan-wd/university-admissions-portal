import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID, createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import { db } from "../dist/config/db.js";

process.env.WEB_ORIGIN = "https://portal.example";
process.env.TRUSTED_PROXY = "loopback";
const { default: app } = await import("../dist/app.js");

test("signup, role-specific login, provisioning and session lifecycle", async (t) => {
  const clientIp =
    "2001:db8:" +
    randomUUID().slice(0, 4) +
    ":" +
    randomUUID().slice(0, 4) +
    "::1";
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const root = "http://127.0.0.1:" + server.address().port + "/api/auth/";
  const agent = {
    email: randomUUID() + "@example.invalid",
    password: randomUUID(),
  };
  const admin = {
    email: randomUUID() + "@example.invalid",
    password: randomUUID(),
  };
  const signup = { ...agent, name: "Test Agent" };
  t.after(async () => {
    server.close();
    await db.user.deleteMany({
      where: { email: { in: [agent.email, admin.email] } },
    });
    await db.$disconnect();
  });
  async function request(
    path,
    status,
    body,
    cookie = "",
    origin = process.env.WEB_ORIGIN,
  ) {
    const response = await fetch(root + path, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        "X-Forwarded-For": clientIp,
        "Content-Type": "application/json",
        origin,
        cookie,
      },
      body: JSON.stringify(body),
    });
    assert.equal(response.status, status, path);
    assert.equal(response.headers.get("cache-control"), "no-store");
    return response;
  }
  function provision({ email, password }) {
    return spawnSync(
      process.execPath,
      ["scripts/create-admin.mjs", "Test Admin", email],
      { input: password },
    ).status;
  }
  await request("me", 401);
  await request("agents/signup", 403, signup, "", "https://other.example");
  await request("agents/signup", 400, { ...signup, role: "ADMIN" });
  await request("agents/signup", 400, { ...signup, password: "x".repeat(257) });
  await request("agents/signup", 400, { ...signup, name: "x".repeat(9000) });
  const results = await Promise.all(
    [signup, { ...signup, email: agent.email.toUpperCase() }].map(
      async (body) => (await request("agents/signup", 200, body)).json(),
    ),
  );
  assert.deepEqual(results[0], results[1]);
  assert.deepEqual(
    await (
      await request("agents/signup", 200, {
        ...signup,
        name: "Changed",
        password: randomUUID(),
      })
    ).json(),
    results[0],
  );
  assert.equal(provision(admin), 0);
  assert.equal(provision(agent), 1);
  await request("agents/signup", 200, {
    ...admin,
    name: "Changed",
    password: randomUUID(),
  });
  const invalid = await (
    await request("agents/login", 401, { ...agent, password: randomUUID() })
  ).json();
  for (const [path, body] of [
    ["agents/login", admin],
    ["admin/login", agent],
    ["admin/login", { ...agent, email: randomUUID() + "@example.invalid" }],
  ]) {
    const response = await request(path, 401, body);
    assert.deepEqual(await response.json(), invalid);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  for (const [path, body, role, name] of [
    ["agents/login", agent, "AGENT", "Test Agent"],
    ["admin/login", admin, "ADMIN", "Test Admin"],
  ]) {
    const response = await request(path, 200, body);
    const profile = await response.json();
    assert.deepEqual(profile, { id: profile.id, name, role });
    const header = response.headers.get("set-cookie");
    for (const flag of ["HttpOnly", "Secure", "SameSite=Lax"])
      assert.ok(header.includes(flag));
    assert.doesNotMatch(header, /domain=/i);
    const cookie = header.split(";")[0];
    const tokenDigest = createHash("sha256")
      .update(cookie.split("=")[1])
      .digest("hex");
    assert.deepEqual(
      await (await request("me", 200, undefined, cookie)).json(),
      profile,
    );
    await request("logout", 403, {}, cookie, "");
    if (role === "ADMIN") {
      await db.session.update({
        where: { tokenDigest },
        data: { expiresAt: new Date(0) },
      });
      await request("me", 401, undefined, cookie);
    }
    const logout = await request("logout", 204, {}, cookie);
    assert.match(logout.headers.get("set-cookie"), /Expires=.*1970/);
    assert.equal(await db.session.count({ where: { tokenDigest } }), 0);
    await request("me", 401, undefined, cookie);
  }
  await request("logout", 204, {});
  const missing = {
    email: randomUUID() + "@example.invalid",
    password: randomUUID(),
  };
  for (let n = 0; n < 10; n++) await request("agents/login", 401, missing);
  await request("admin/login", 429, {
    ...missing,
    email: missing.email.toUpperCase(),
  });
  for (let n = 0; n < 4; n++) await request("agents/signup", 400, {});
  await request("agents/signup", 429, {});
});
