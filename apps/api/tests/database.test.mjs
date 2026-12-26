import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { PrismaClient } from "@prisma/client";

test("catalogs, account constraints and application defaults", async () => {
  const db = new PrismaClient();
  const rollback = new Error("rollback test data");
  try {
    const program = await db.program.findUniqueOrThrow({
      where: { code: "BSCS" },
    });
    const intake = await db.intake.findUniqueOrThrow({
      where: { code: "2027-FALL" },
    });
    const account = {
      name: "Test Agent",
      role: "AGENT",
      email: randomUUID() + "@example.invalid",
      passwordHash: "unusable",
    };
    const data = {
      firstName: "Test",
      lastName: "Student",
      email: "student@example.invalid",
      dateOfBirth: new Date("2001-02-03"),
      previousQualification: "Diploma",
      programId: program.id,
      intakeId: intake.id,
    };
    await assert.rejects(
      db.$transaction(async (tx) => {
        const agent = await tx.user.create({ data: account });
        const application = await tx.application.create({
          data: { ...data, agentId: agent.id },
        });
        assert.equal(application.version, 1);
        assert.equal(application.status, "SUBMITTED");
        assert.deepEqual(application.dateOfBirth, data.dateOfBirth);
        await tx.application.create({ data: { ...data, agentId: agent.id } });
        throw rollback;
      }),
      (error) => error === rollback,
    );
    await assert.rejects(
      db.$transaction(async (tx) => {
        await tx.user.create({ data: account });
        await tx.user.create({ data: account });
        throw rollback;
      }),
      { code: "P2002" },
    );
    await assert.rejects(
      db.$transaction(async (tx) => {
        await tx.user.create({
          data: { ...account, email: account.email.toUpperCase() },
        });
        throw rollback;
      }),
      /User_email_normalized/,
    );
    await assert.rejects(
      db.application.create({ data: { ...data, agentId: randomUUID() } }),
      { code: "P2003" },
    );
  } finally {
    await db.$disconnect();
  }
});
