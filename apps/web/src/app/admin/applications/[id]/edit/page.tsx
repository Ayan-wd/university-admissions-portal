import ApplicationScreen from "../../../../../features/applications/application";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <ApplicationScreen admin id={(await params).id} edit />;
}
