import { PrismaClient } from "@prisma/client";

const source = process.env.DATABASE_URL;
if (source && !URL.canParse(source)) throw new Error("Invalid DATABASE_URL");
const url = source ? new URL(source) : undefined;
if (url && !url.searchParams.has("connection_limit"))
  url.searchParams.set("connection_limit", "5");
export const db = new PrismaClient({
  datasourceUrl: url?.toString(),
  log:
    process.env.NODE_ENV === "benchmark"
      ? [{ emit: "event", level: "query" }]
      : [],
});
