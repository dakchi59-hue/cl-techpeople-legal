import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MetaPublishPanel } from "@/components/MetaPublishPanel";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getJobAd } from "@/lib/jobs-db";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Meta Setup" };

export default async function MetaPage({ params }: PageProps) {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  const id = Number((await params).id);
  if (!(await getJobAd(id))) notFound();
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Meta Setup</h1>
        <p>Facebook und Instagram werden gemeinsam veröffentlicht. Der Standardstatus ist PAUSED.</p>
      </header>
      <MetaPublishPanel jobId={id} />
    </section>
  );
}
