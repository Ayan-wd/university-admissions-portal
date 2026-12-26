import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { chromium } from "playwright";

test("agent signup, submission, editing, conflict and sign-out", async (t) => {
  const browser = await chromium.launch({ channel: "chrome" });
  t.after(() => browser.close());
  const context = await browser.newContext({
    baseURL: `http://localhost:${Number(process.env.TEST_WEB_PORT ?? 3000)}`,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  let sensitiveUrl = false;
  page.on("request", (req) => {
    if (/[?&](email|password|confirmation)=/.test(req.url()))
      sensitiveUrl = true;
  });
  const email = randomUUID() + "@example.invalid",
    password = randomUUID();
  const field = (name) => page.getByLabel(name, { exact: true });
  const button = (name) => page.getByRole("button", { name, exact: true });
  const text = (value) => page.getByText(value, { exact: true }).waitFor();
  await page.goto("/");
  await page.getByRole("link", { name: "Create an account" }).click();
  await field("Full name").fill("Test Agent");
  await field("Email address").fill(email);
  await field("Password").fill(password);
  await field("Confirm password").fill(randomUUID());
  await button("Create account").click();
  await text("Passwords do not match.");
  await field("Confirm password").fill(password);
  await button("Create account").click();
  await text("Registration received. Sign in to continue.");
  await field("Email address").fill(email);
  await field("Password").fill(password);
  await button("Sign in").click();
  await text("No applications yet");
  assert.equal(sensitiveUrl, false);
  await page.getByRole("link", { name: /New application/ }).click();
  await field("First name").fill("Sam");
  await field("Last name").fill("Student");
  await field("Student email").fill("student@example.invalid");
  await field("Date of birth").fill("2001-02-03");
  await field("Program").selectOption({ index: 1 });
  await field("Intake").selectOption({ index: 1 });
  await field("Previous qualification").fill("Diploma");
  const phone = field("Phone number");
  await button("Submit application").click();
  assert.ok(await phone.evaluate((input) => input.validity.valueMissing));
  await phone.fill("abc");
  await button("Submit application").click();
  await page.locator("form").getByRole("alert").waitFor();
  assert.equal(await field("First name").inputValue(), "Sam");
  await page.locator("input[name=phone]").fill("+1 202 555 0100");
  await button("Submit application").click();
  await text("Application submitted.");
  await text("Submitted");
  const detail = new URL(page.url()).pathname;
  await page.getByRole("link", { name: /My applications/ }).click();
  await page.getByRole("link", { name: /Sam Student/ }).waitFor();
  await page.getByRole("combobox").selectOption("APPROVED");
  await text("No matching applications");
  await button("Clear filter").click();
  await page.getByRole("link", { name: /Sam Student/ }).click();
  await page.getByRole("link", { name: "Edit application" }).click();
  await field("Last name").fill("Revised");
  const stale = await context.newPage();
  await stale.goto(page.url());
  await stale.getByLabel("Last name").fill("Draft");
  await button("Save changes").click();
  await text("Changes saved.");
  await text("Sam Revised");
  await stale.getByRole("button", { name: "Save changes" }).click();
  await stale.locator("form").getByRole("alert").waitFor();
  assert.match(
    await stale.locator("form").getByRole("alert").innerText(),
    /changed/,
  );
  assert.equal(await stale.getByLabel("Last name").inputValue(), "Draft");
  await stale.close();
  await page.setViewportSize({ width: 375, height: 800 });
  await page.reload();
  await text("Sam Revised");
  await page.getByRole("link", { name: "Edit application" }).click();
  await button("Cancel").waitFor();
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await button("Cancel").click();
  await text("Sam Revised");
  const original = await (
    await page.request.get("/api" + detail.replace("/agent", ""))
  ).json();
  const {
    firstName,
    email: studentEmail,
    phone: studentPhone,
    dateOfBirth,
    programId,
    intakeId,
    previousQualification,
  } = original;
  for (let i = 0; i < 20; i++) {
    const response = await page.request.post("/api/applications", {
      headers: { origin: new URL(page.url()).origin },
      data: {
        firstName,
        lastName: "Sample " + i,
        email: studentEmail,
        phone: studentPhone,
        dateOfBirth,
        programId,
        intakeId,
        previousQualification,
      },
    });
    assert.equal(response.status(), 201);
  }
  await page.getByRole("link", { name: /My applications/ }).click();
  const pending = Promise.withResolvers();
  await page.route("**/api/applications?page=2", async (route) => {
    await pending.promise;
    await route.continue();
  });
  await button("Next").click();
  try {
    await page.getByText("Loading applications", { exact: true }).waitFor();
  } finally {
    pending.resolve();
  }
  const current = page.locator('nav [aria-current="page"]');
  await current.filter({ hasText: "2" }).waitFor();
  assert.ok(await button("Next").isDisabled());
  assert.equal(await page.locator(".row-actions").count(), 1);
  assert.equal(await page.locator(".row-actions button").count(), 0);
  assert.ok(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  );
  await button("Previous").click();
  await current.filter({ hasText: "1" }).waitFor();
  assert.ok(await button("Previous").isDisabled());
  await button("Page 2").click();
  await current.filter({ hasText: "2" }).waitFor();
  await button("Sign out").click();
  await text("You’re signed out.");
  await page.goto(detail);
  await text("Please sign in again to continue.");
});
