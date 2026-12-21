import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SocialAdsPanel } from "@/components/SocialAdsPanel";
import { VerwaltungGate } from "@/components/VerwaltungGate";
import { isOwner } from "@/lib/admin";
import { getJobAd } from "@/lib/jobs-db";
import { getSessionUser } from "@/lib/session";

type PageProps = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Social Ads" };

export default async function SocialPage({ params }: PageProps) {
  const [owner, user] = await Promise.all([isOwner(), getSessionUser()]);
  if (!owner) return <VerwaltungGate signedIn={Boolean(user)} />;
  const id = Number((await params).id);
  if (!(await getJobAd(id))) notFound();
  return (
    <section className="section">
      <header className="page-hero" style={{ marginTop: 0 }}>
        <p className="section__eyebrow">Administration</p>
        <h1>Social Ads</h1>
        <p>Meta gilt für Facebook und Instagram. TikTok ist nur Text zum Kopieren.</p>
      </header>
      <SocialAdsPanel jobId={id} />
    </section>
  );
}
