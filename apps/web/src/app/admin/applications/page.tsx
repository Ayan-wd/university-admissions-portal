import Dashboard from "../../../features/applications/dashboard";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ deleted?: string }>;
}) {
  return <Dashboard admin deleted={(await searchParams).deleted === "1"} />;
}
