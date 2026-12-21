# CL Technology GmbH

Marketing-Website für **CL Technology GmbH**.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Bewerbungen, Kontaktnachrichten, Seitentexte, Schulungen und Produkte in Postgres / PGlite

## Entwicklung

```bash
npm install
npm run dev
```

Setzen Sie vor dem Start die Umgebungsvariable `ADMIN_SECRET`. Ohne diesen Wert bleibt die Bearbeitung gesperrt. Der Wert gehört nicht in den Quellcode und nicht in Git.

- `/` Startseite mit Unternehmensintro und 5er-Karussell
- Leistungsseiten über das Hauptmenü
- `/kontakt` Kontaktformular
- `/karriere` Bewerbung
- `/datenschutz`
- `/verwaltung` Administrationsbereich

## Bearbeitung

Seitentexte, Schulungen und Produkte können nur nach Anmeldung mit `ADMIN_SECRET` geändert werden.

- Umgebungsvariable: `ADMIN_SECRET`
- Lokal und nach der Veröffentlichung gilt dieselbe Regel: `/verwaltung` fragt den Schlüssel ab.
- Besucher sehen weder „Texte bearbeiten“ noch die Verwaltungswerkzeuge.
- Ohne gesetztes `ADMIN_SECRET` lehnen `/verwaltung` und die Bearbeitungs-APIs Änderungen ab.

## Build

```bash
npm run build
npm start
```
