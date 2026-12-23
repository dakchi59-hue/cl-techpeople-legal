create table if not exists contact_messages (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  phone text,
  message text not null
);

create index if not exists contact_messages_created_at_idx
  on contact_messages (created_at desc);

update page_texts
set value = 'Schwerpunkt: Softwarequalität, agile Transformation und Entwicklung von IT-Lösungen. Der Geschäftsführer verfügt über 24 Jahre Berufserfahrung. Auf dieser Grundlage bieten wir praxisorientierte Dienstleistungen an.',
    updated_at = now()
where key = 'home.intro.body'
  and value like '%24 Jahren Berufserfahrung%';

update page_texts
set value = 'CL Technology GmbH verarbeitet personenbezogene Daten im Rahmen dieser Website, im Kontaktformular und im Bewerbungsprozess. Kontaktanfragen (Name, E-Mail, optionale Telefonnummer und Nachricht) werden zur Bearbeitung Ihres Anliegens gespeichert. Bewerbungsdaten (Name, Kontakt, Motivationsschreiben und optionale Angaben) werden ausschließlich zur Bearbeitung Ihrer Bewerbung gespeichert und nicht an Dritte verkauft.',
    updated_at = now()
where key = 'datenschutz.p1'
  and value like '%insbesondere im Bewerbungsprozess%';
