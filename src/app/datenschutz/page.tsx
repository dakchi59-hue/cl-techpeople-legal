import type { Metadata } from "next";
import { EditableText } from "@/components/EditableText";

export const metadata: Metadata = {
  title: "Datenschutz",
  description:
    "Datenschutzerklärung von CL Technology GmbH zu Website und Bewerbungsprozessen.",
};

export default function DatenschutzPage() {
  return (
    <article className="legal">
      <EditableText k="datenschutz.eyebrow" as="p" className="section__eyebrow" />
      <EditableText k="datenschutz.title" as="h1" />
      <EditableText k="datenschutz.p1" as="p" />
      <EditableText k="datenschutz.p2" as="p" />
      <EditableText k="datenschutz.p3" as="p" />
    </article>
  );
}
