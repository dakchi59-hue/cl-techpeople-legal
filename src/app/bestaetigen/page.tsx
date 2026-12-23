import { redirect } from "next/navigation";
import { safeApplicationReturn } from "@/lib/apply-return";

export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; weiter?: string }>;
}) {
  const { token, weiter } = await searchParams;
  if (!token) redirect("/anmelden?fehler=bestaetigung");
  const next = safeApplicationReturn(weiter);
  redirect(
    `/api/auth/confirm?token=${encodeURIComponent(token)}${
      next ? `&weiter=${encodeURIComponent(next)}` : ""
    }`,
  );
}
