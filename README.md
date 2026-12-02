# MY CONTROL

MY CONTROL is a responsive personal and business management application built with Next.js, Tailwind CSS, Supabase, Recharts, React Hook Form, Zod, and Lucide.

## Local setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Create `.env.local` from `.env.example` and add your Supabase project URL and anon key.
3. Apply the SQL migrations in `supabase/migrations/` in filename order in the Supabase SQL Editor. The latest migration provisions a private workspace for every new user and any existing user without one.
4. Start the app:
   ```bash
   npm run dev
   ```
5. Open `http://localhost:3000`.

## Supabase

Create a Supabase project, enable email/password sign-ups (and configure email confirmation if desired), and apply all migrations. New users can create an account from the login screen. Each user gets a private workspace, and their Google Drive connection and app data are isolated from other users.

Before production use, verify RLS for every table. Personal records are restricted to owner roles; business records are shared with organization members according to role.

## Google Drive

Google Drive stores application records in a separate Google Sheets spreadsheet for each section. Each user authorizes their own Google account; spreadsheets are created in that account's private Drive folder and can be downloaded in Excel format.

1. Create an OAuth 2.0 Web application in Google Cloud Console.
2. Enable the Google Drive API.
3. Enable the Google Sheets API in the same Google Cloud project.
4. Add `http://localhost:3000/api/google-drive/callback` as an authorised redirect URI for local development.
5. Set `GOOGLE_DRIVE_CLIENT_ID`, `GOOGLE_DRIVE_CLIENT_SECRET`, and `GOOGLE_DRIVE_REDIRECT_URI` in `.env.local`.
6. Open Settings and select **Conectează Google Drive**.

Application records are saved in a private `MY CONTROL - Baza de date` folder. Each section has its own Google Sheets file with readable column headers. When Drive is unavailable, the app uses the browser's local copy and shows that the data is not synced.

OAuth tokens are associated with the current user's organisation and refresh access only after authorisation. Keep OAuth secrets and service-account private keys in server environment variables only. Supabase private storage is the secure fallback.

## Deploy

```bash
npm run build
npm run start
```

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in the host environment. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also supported.
