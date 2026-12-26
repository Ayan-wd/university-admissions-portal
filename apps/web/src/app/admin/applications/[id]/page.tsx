import ApplicationScreen from "../../../../features/applications/application";
export default async function Detail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { saved } = await searchParams;
  return (
    <ApplicationScreen
      admin
      id={(await params).id}
      notice={
        saved === "reviewed"
          ? "Review status updated."
          : saved === "edited"
            ? "Changes saved."
            : undefined
      }
    />
  );
}
