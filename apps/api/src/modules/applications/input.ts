import { ReviewStatus } from "@prisma/client";
import { z } from "zod";

const text = (max: number) => z.string().trim().min(1).max(max);
const id = z.int().positive().max(2147483647);
const version = id.max(2147483646);
const status = z.enum(ReviewStatus);
export const details = z.strictObject({
  firstName: text(100),
  lastName: text(100),
  email: text(254).email(),
  phone: z
    .string()
    .trim()
    .max(32)
    .regex(/^$|^(?=.*[0-9])\+?[0-9 ().-]+$/)
    .nullish(),
  dateOfBirth: z.iso
    .date()
    .refine(
      (value) =>
        value >= "0001-01-01" && value <= new Date().toISOString().slice(0, 10),
      "Enter a valid date that is not in the future.",
    )
    .transform((value) => new Date(value)),
  programId: id,
  intakeId: id,
  previousQualification: text(200),
  notes: z.string().trim().max(2000).nullish(),
});
export const edit = details
  .partial()
  .extend({ version })
  .refine(
    (data) => Object.keys(data).length > 1,
    "Provide at least one change.",
  );
export const review = z.strictObject({ status, version });
const pageNumber = z
  .string()
  .regex(/^[1-9]\d*$/)
  .transform(Number);
export const filters = z.strictObject({
  page: pageNumber.pipe(z.int().max(1000000)).default(1),
  pageSize: pageNumber.pipe(z.int().max(50)).default(20),
  status: status.optional(),
});
export function invalid(error: z.ZodError) {
  const { fieldErrors, formErrors } = z.flattenError(error);
  return {
    code: "INVALID_INPUT",
    message: formErrors[0] ?? "Check the submitted fields.",
    fieldErrors,
  };
}
