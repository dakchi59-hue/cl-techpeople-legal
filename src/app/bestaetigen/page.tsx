import { redirect } from "next/navigation";

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  if (!token) redirect("/anmelden?fehler=bestaetigung");
  redirect(`/api/auth/confirm?token=${encodeURIComponent(token)}`);
}
