import { getSessionUser } from "@/lib/session";

export async function isOwner(): Promise<boolean> {
  const user = await getSessionUser();
  return Boolean(user?.confirmed && user.role === "admin");
}

export async function requireConfirmedUser() {
  const user = await getSessionUser();
  if (!user) return { error: "Bitte melden Sie sich an.", status: 401 as const };
  if (!user.confirmed) {
    return {
      error: "Bitte bestätigen Sie zuerst Ihre E-Mail-Adresse.",
      status: 403 as const,
    };
  }
  return { user };
}
