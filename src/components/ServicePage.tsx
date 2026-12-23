import { EditableText } from "@/components/EditableText";

type ServicePageProps = {
  prefix: string;
};

export function ServicePage({ prefix }: ServicePageProps) {
  return (
    <>
      <header className="page-hero">
        <EditableText k={`${prefix}.eyebrow`} as="p" className="section__eyebrow" />
        <EditableText k={`${prefix}.title`} as="h1" />
        <EditableText k={`${prefix}.lead`} as="p" />
      </header>
      <section className="section" style={{ paddingTop: "1rem" }}>
        <div className="about-panel">
          <EditableText k={`${prefix}.body`} as="p" />
        </div>
      </section>
    </>
  );
}
