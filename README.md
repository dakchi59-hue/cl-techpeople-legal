# CL Technology GmbH

Marketing-Website für **CL Technology GmbH**.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Bewerbungen, Seitentexte, Schulungen und Produkte in Postgres / PGlite

## Entwicklung

```bash
npm install
npm run dev
```

- `/` Startseite mit Unternehmensintro und 5er-Karussell
- Leistungsseiten über das Hauptmenü
- `/karriere` Bewerbung
- `/datenschutz`
- `/verwaltung` Inhaberbereich

## Bearbeitung

Seitentexte, Schulungen und Produkte werden in der Datenbank gespeichert.

- Umgebungsvariable: `ADMIN_SECRET`
- Lokal ohne `ADMIN_SECRET` und ohne `CURSOR_APP_ID` ist ein klar gekennzeichneter lokaler Bearbeitungsmodus aktiv.
- Nach der Veröffentlichung muss `ADMIN_SECRET` gesetzt sein. Der Wert gehört nicht in den Quellcode.

## Build

```bash
npm run build
npm start
```
