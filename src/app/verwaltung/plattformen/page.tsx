import type { Metadata } from "next";
import { PlatformSetup } from "@/components/PlatformSetup";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getSessionUser } from "@/lib/session";

export const metadata: Metadata = { title: "Plattform-Setup" };

export default async function PlatformsPage() {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Plattform-Setup</h1>
        <p>Meta, Apollo, KI, Bilder, Videos und weitere Plattformen. Geheimnisse werden nicht vollständig angezeigt.</p>
      </header>
      <PlatformSetup />
    </section>
  );
}
