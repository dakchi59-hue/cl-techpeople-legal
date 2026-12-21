# CL Technology GmbH

Marketing-Website für **CL Technology GmbH**.

## Stack

- Next.js (App Router) + TypeScript + Tailwind CSS
- Konten, Profile, Dokumente, Stellenanzeigen, Bewerbungen und CMS-Daten in Postgres / PGlite

## Entwicklung

```bash
npm install
npm run dev
```

- `/registrieren` Konto mit E-Mail und Passwort
- `/anmelden` Anmeldung
- `/profil` Bewerberprofil
- `/karriere` Stellenanzeigen und Bewerbung
- `/verwaltung` Administration

## Konten und Administration

Passwörter werden nur als Hash gespeichert. Öffentliche Registrierung legt ein normales Benutzerkonto an. Bis zur E-Mail-Bestätigung kann sich der Benutzer nicht bewerben.

Die Administration erfolgt über ein Admin-Konto, nicht mehr über einen öffentlichen Bearbeitungsschlüssel.

Umgebungsvariablen, Werte gehören nicht in Git:

- `SESSION_SECRET` signiert die Anmeldesitzung
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, optional `SMTP_SECURE=1`
- `SITE_ORIGIN` für Bestätigungslinks
- `OPENAI_API_KEY` optional für die Lebenslauf-Auswertung

Wenn SMTP fehlt, wird keine E-Mail als gesendet ausgegeben. In der lokalen Entwicklung erscheint der Bestätigungslink auf der Seite.

Ohne `OPENAI_API_KEY` wird der Lebenslauftext gelesen und nur eindeutig erkennbare Angaben übernommen.

## Build

```bash
npm run build
npm start
```
