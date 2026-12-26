import AuthForm from "../../../features/auth/auth-form";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{ expired?: string; logout?: string }>;
}) {
  const q = await searchParams;
  return (
    <AuthForm
      admin
      notice={
        q.expired
          ? "Please sign in again to continue."
          : q.logout
            ? "You’re signed out."
            : undefined
      }
    />
  );
}
