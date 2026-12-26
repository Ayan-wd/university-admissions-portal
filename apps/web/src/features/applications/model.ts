export const applicationsPath = (admin: boolean) =>
  admin ? "/admin/applications" : "/agent/applications";
export const statuses = {
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};
type Option = { id: number; name: string };
export type Catalog = { programs: Option[]; intakes: Option[] };
export type Summary = {
  id: string;
  firstName: string;
  lastName: string;
  status: keyof typeof statuses;
  updatedAt: string;
  version: number;
};
export type Row = Summary & {
  agent?: { name: string };
  program: { name: string };
  intake: { name: string };
};
export type Application = Summary & {
  email: string;
  phone: string | null;
  dateOfBirth: string;
  programId: number;
  intakeId: number;
  previousQualification: string;
  notes: string | null;
};
