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
- `/verwaltung` Administration, nur für Admins
- `/verwaltung/stellenanzeige` neue Stellenanzeige
- `/verwaltung/admins/neu` neuen Admin anlegen
- `/verwaltung/schulungen` Schulungen anlegen und verwalten
- `/verwaltung/produkte` Produkte anlegen und verwalten
- `/verwaltung/mail` E-Mail-Einstellungen
- `/karriere/[id]` Stellendetails und Bewerbung

## Konten und Administration

Passwörter werden nur als Hash gespeichert. Öffentliche Registrierung legt ein normales Benutzerkonto an. Bis zur E-Mail-Bestätigung kann sich der Benutzer nicht bewerben.

Die Administration erfolgt über ein Admin-Konto, nicht mehr über einen öffentlichen Bearbeitungsschlüssel.

Umgebungsvariablen, Werte gehören nicht in Git:

- `SESSION_SECRET` signiert die Anmeldesitzung
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, optional `SMTP_SECURE=1`
- `SITE_ORIGIN` für Bestätigungslinks
- `OPENAI_API_KEY` optional für die Lebenslauf-Auswertung

Admins können den Mailserver unter `/verwaltung/mail` speichern. Das Passwort wird verschlüsselt gespeichert und nach dem Speichern nicht wieder angezeigt. Ein leeres Passwortfeld behält das aktuelle Passwort. `SESSION_SECRET` verschlüsselt dieses gespeicherte Passwort.

Sind noch keine Einstellungen gespeichert, gelten die `SMTP_*`-Umgebungsvariablen. Vorgesehene Standardwerte, ohne Passwort:

- Host `smtp.ionos.de`
- Port `465`
- Verschlüsselung SSL/TLS, ohne STARTTLS
- Benutzer `info@spantalent.de`
- Absender `SpanTalent <info@spantalent.de>`
- Antwortadresse und Kontaktziel `info@spantalent.de`

Wenn weder gespeicherte Einstellungen noch SMTP-Umgebungswerte vorhanden sind, wird keine E-Mail als gesendet ausgegeben. In der lokalen Entwicklung erscheint der Bestätigungslink auf der Seite.

Das Kontaktformular speichert die Nachricht und sendet sie an das Kontaktziel. Reply-To ist die Besucheradresse, sonst die konfigurierte Antwortadresse. Absender ist der konfigurierte Absender.

Ohne `OPENAI_API_KEY` wird der Lebenslauftext gelesen und nur eindeutig erkennbare Angaben übernommen.

## Build

```bash
npm run build
npm start
```
