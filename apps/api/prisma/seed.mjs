import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const programs = [
  { code: "BSCS", name: "BS Computer Science" },
  { code: "BBA", name: "Bachelor of Business Administration" },
  { code: "BSMATH", name: "BS Mathematics" },
];
const intakes = [
  { code: "2027-SPRING", name: "Spring 2027" },
  { code: "2027-FALL", name: "Fall 2027" },
];

try {
  await db.$transaction([
    db.program.createMany({ data: programs, skipDuplicates: true }),
    db.intake.createMany({ data: intakes, skipDuplicates: true }),
  ]);
} finally {
  await db.$disconnect();
}
