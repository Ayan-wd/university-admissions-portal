import AuthForm from "../../../features/auth/auth-form";
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<Record<string, string>>;
}) {
  const q = await searchParams;
  return (
    <AuthForm
      notice={
        q.registered
          ? "Registration received. Sign in to continue."
          : q.expired
            ? "Please sign in again to continue."
            : q.logout
              ? "You’re signed out."
              : undefined
      }
    />
  );
}
