import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import test from "node:test";
import { chromium } from "playwright";

test("admin review and deletion are reflected in the owning agent portal", async (t) => {
  const baseURL = `http://localhost:${Number(process.env.TEST_WEB_PORT ?? 3000)}`;
  const password = randomUUID();
  const suffix = randomUUID().slice(0, 8);
  const email = "admin-" + suffix + "@example.invalid";
  execFileSync(
    "node",
    [
      "--env-file-if-exists=.env",
      "scripts/create-admin.mjs",
      "Test Admin",
      email,
    ],
    { cwd: "../api", input: password },
  );
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  async function page() {
    const context = await browser.newContext({ baseURL });
    context.setDefaultTimeout(15000);
    return context.newPage();
  }
  async function submit(name) {
    const agent = await page();
    const credentials = {
      email: name + suffix + "@example.invalid",
      password: randomUUID(),
    };
    async function post(path, data, status = 200) {
      const response = await agent.request.post("/api/" + path, {
        headers: { origin: baseURL },
        data,
      });
      assert.equal(response.status(), status, path);
      return response.json();
    }
    await post("auth/agents/signup", { ...credentials, name });
    await post("auth/agents/login", credentials);
    const { programs, intakes } = await (
      await agent.request.get("/api/catalog")
    ).json();
    const row = await post(
      "applications",
      {
        firstName: name,
        phone: "+1 202 555 0100",
        lastName: suffix,
        email: "student@example.invalid",
        dateOfBirth: "2002-03-04",
        previousQualification: "Diploma",
        programId: programs[0].id,
        intakeId: intakes[0].id,
      },
      201,
    );
    return { agent, row, credentials };
  }
  const { agent, row, credentials } = await submit("Alex");
  const other = await submit("Casey");
  const admin = await page();
  const adminPath = "/admin/applications/" + row.id;
  const agentPath = "/agent/applications/" + row.id;
  const link = (p, id) => p.locator('.line > a[href="' + id + '"]');
  const button = (name) => admin.getByRole("button", { name, exact: true });
  const text = (p, value) => p.getByText(value, { exact: true }).waitFor();
  await other.agent.goto(agentPath);
  await other.agent.getByText(/Application not found/).waitFor();
  await agent.goto(agentPath);
  await text(agent, "Submitted");
  assert.equal(
    await agent.getByRole("button", { name: "Delete application" }).count(),
    0,
  );
  await admin.goto("/admin/login");
  async function login(account, secret) {
    await admin.getByLabel("Email address").fill(account);
    await admin.getByLabel("Password", { exact: true }).fill(secret);
    await button("Sign in").click();
  }
  await login(credentials.email, credentials.password);
  await text(admin, "Invalid email or password.");
  const session = Promise.withResolvers();
  await admin.route(
    "**/api/auth/me",
    async (route) => {
      await session.promise;
      await route.continue();
    },
    { times: 1 },
  );
  const list = admin.waitForResponse("**/api/applications?page=1");
  await login(email, password);
  try {
    assert.equal((await list).status(), 200);
    assert.equal(await admin.locator(".row-actions").count(), 0);
  } finally {
    session.resolve();
  }
  await text(admin, "All applications");
  const otherPath = "/admin/applications/" + other.row.id;
  assert.match(await link(admin, adminPath).innerText(), /Agent · Alex/);
  assert.match(await link(admin, otherPath).innerText(), /Agent · Casey/);
  const actions = admin.getByRole("group", {
    name: "Actions for Alex " + suffix,
  });
  await actions.getByRole("button", { name: "Delete" }).click();
  await admin
    .getByRole("dialog")
    .getByRole("button", { name: "Cancel" })
    .click();
  await actions.getByRole("link", { name: "View" }).click();
  await admin.getByRole("link", { name: "Edit application" }).click();
  await admin.getByLabel("Previous qualification").fill("Updated diploma");
  await button("Save changes").click();
  await text(admin, "Changes saved.");
  await admin.getByLabel("Review status").selectOption("UNDER_REVIEW");
  await button("Update status").click();
  await text(admin, "Review status updated.");
  await agent.reload();
  await text(agent, "Updated diploma");
  await text(agent, "Under review");
  await admin.getByRole("link", { name: /All applications/ }).click();
  await admin
    .getByLabel("Status", { exact: true })
    .selectOption("UNDER_REVIEW");
  await admin.locator(".rows .UNDER_REVIEW").first().waitFor();
  assert.equal(await link(admin, otherPath).count(), 0);
  await link(admin, adminPath).click();
  await admin.setViewportSize({ width: 375, height: 800 });
  await button("Delete application").click();
  const dialog = admin.getByRole("dialog", { name: "Delete application?" });
  await dialog.waitFor();
  assert.ok(
    await button("Cancel").evaluate((el) => el === document.activeElement),
  );
  await button("Cancel").click();
  await dialog.waitFor({ state: "hidden" });
  await admin.reload();
  await text(admin, "Updated diploma");
  await button("Delete application").click();
  await button("Delete permanently").click();
  await text(admin, "Application deleted.");
  await link(admin, otherPath).waitFor();
  assert.equal(await link(admin, adminPath).count(), 0);
  await agent.goto("/agent/applications");
  await text(agent, "No applications yet");
  await agent.goto(agentPath);
  await agent.getByText(/Application not found/).waitFor();
  assert.equal(
    (await admin.request.get("/api/applications/" + row.id)).status(),
    404,
  );
  await button("Sign out").click();
  await text(admin, "You’re signed out.");
  assert.equal(new URL(admin.url()).pathname, "/admin/login");
});
