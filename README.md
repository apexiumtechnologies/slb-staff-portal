# Staff Documents and Work Permit Portal

Built by Apexium Technologies Ltd for the client's staff onboarding and work permit paperwork (Starter option).

## What it does

- **Worker forms, one link per person.** Staff create a link for a named person and a section (E-Visa, TWP for STA, TWP for Consultants or LDAP) and send it, for example on WhatsApp. The person fills in the form, uploads their documents and submits once. The link then closes for good.
- **Records area.** Managers and authorised staff sign in with the shared staff password, search by name or section, view each record and download its documents.
- **Timesheets.** Managers sign in with the separate manager password and keep monthly timesheets and manpower invoices. Staff cannot see this section or its files.
- **Agreements.** LDAP links offer the blank agreements to download, sign and upload. Anyone who opens the LDAP module can download the blank templates, so treat them as public. Signed copies go to private storage.

## Security in this build

- Two shared passwords (Starter option), stored only as bcrypt hashes. Sessions last 8 hours.
- 5 wrong passwords from one address lock sign-in for 15 minutes.
- Link tokens are random and stored only as hashes. A link works once, and two tabs cannot submit the same link twice.
- Files go straight from the browser to a private Supabase Storage bucket (encrypted at rest). Every file is checked on submit: it must belong to that link, be 10 MB or less, and really be a PDF, JPG or PNG (Excel is also allowed for timesheets).
- Every sign-in, record view, download, link and deletion is written to `audit_log`.
- Pages are marked `noindex` and sent with strict security headers.

Known limits of the Starter option: everyone with the staff password shares one identity, so the audit log shows "staff", not a named person, and removing one person's access means changing the password for everyone. The Standard option (personal logins) fixes both.

## Set up (about 30 minutes)

### 1. Supabase (database and file storage)
1. Create a project at supabase.com (region: closest to Nigeria, e.g. eu-west / London).
2. SQL Editor: paste and run `db/schema.sql`.
3. Storage: create a bucket named `portal-files`. Keep it **private**. Set the file size limit to 10 MB.
4. Project Settings: copy the database connection string (Transaction pooler), the project URL and the `service_role` key.

### 2. Passwords
```
npm install
npm run hash -- "the staff password"
npm run hash -- "the manager password"
```
Use passwords of at least 12 characters. Give the staff password to authorised staff and the manager password to managers only.

### 3. Vercel
Import the GitHub repo and set these environment variables (see `.env.example`):
`DATABASE_URL`, `SESSION_SECRET` (`openssl rand -hex 32`), `STAFF_PASSWORD_HASH`, `MANAGER_PASSWORD_HASH`, `APP_URL` (the live address), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_BUCKET=portal-files`.

On Vercel, paste the hashes as they are. In a local `.env.local` file, write each `$` as `\$`.

### 4. Agreements
Blank agreement PDFs live in `private/agreements/` (never in `public/`):
- `non-employee-access-agreement.pdf` (included)
- `naw-ip-confidentiality-agreement.pdf` (included)
- `ldap-sap-contractor-registration.pdf` (included): LDAP offers it with the two agreements to download, fill in and upload.
- `twp-single-entry-form.xlsx` (included): the client's TWP single entry form. Both TWP modules offer it to download, and require the completed Excel file back.

### 5. Local development
```
cp .env.example .env.local   # fill it in; leave SUPABASE_* blank to store files in ./data/uploads
npm run migrate
npm run dev
```

## Housekeeping

- Files from forms that were started but never submitted stay under `pending/` in the bucket. Clear `pending/` objects older than 30 days from time to time.
- To change a password, generate a new hash, update the variable in Vercel and redeploy. Everyone is signed out within 8 hours, or at once if `SESSION_SECRET` is also changed.
- Managers can delete a record and all its files from the record page, for example when someone leaves.

## Where the fields come from

`lib/sections.ts` holds every field. It follows the client's brief and the documents in the SLB PROJECT folder: E-TWP Requirement, TWP Requirement (NCDMB), TWP Single Entry Form (including the Nigerian understudies sheet), LDAP SAP Contractor Registration and the Non-Employee Access Agreement. To change a form, edit that file.
