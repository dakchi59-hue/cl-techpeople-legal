import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { loadProfile } from "@/lib/profile";
import { getSessionUser } from "@/lib/session";
import { sql } from "@/lib/db";

export const metadata: Metadata = { title: "Bewerberprofil" };

type PageProps = { params: Promise<{ id: string }> };

export default async function ApplicantProfilePage({ params }: PageProps) {
  const [owner, viewer] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(viewer)} />;
  const userId = Number((await params).id);
  if (!Number.isInteger(userId)) notFound();
  const users = await sql<{ email: string }>("select email from users where id = $1", [userId]);
  if (!users[0]) notFound();
  const profiles = await sql<{ user_id: number }>("select user_id from profiles where user_id = $1", [userId]);
  if (!profiles[0]) notFound();
  const bundle = await loadProfile(userId, users[0].email);
  const cv = bundle.documents.find((doc) => doc.kind === "cv");
  const name = [bundle.profile.firstName, bundle.profile.lastName].filter(Boolean).join(" ");

  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Bewerberprofil</h1>
        <p>{name || "Profil"}</p>
      </header>
      <div className="about-panel">
        {bundle.profile.profession ? <p>{bundle.profile.profession}</p> : null}
        <p>{bundle.profile.email}</p>
        {bundle.profile.phone ? <p>{bundle.profile.phone}</p> : null}
        {[bundle.profile.city, bundle.profile.country].filter(Boolean).length ? (
          <p>{[bundle.profile.city, bundle.profile.country].filter(Boolean).join(", ")}</p>
        ) : null}
        {bundle.profile.availableFrom ? <p>Verfügbar ab: {bundle.profile.availableFrom}</p> : null}
        {bundle.profile.description ? <p>{bundle.profile.description}</p> : null}
        {bundle.skills.length ? <p>Qualifikationen: {bundle.skills.map((item) => item.name).join(", ")}</p> : null}
        {cv ? (
          <p>
            <a className="btn btn--ghost" href={`/api/profile/documents/${cv.id}`}>
              Lebenslauf
            </a>
          </p>
        ) : null}
      </div>
      <p>
        <Link href="/verwaltung/bewerbungen">Zurück zu Bewerbungen</Link>
      </p>
    </section>
  );
}
