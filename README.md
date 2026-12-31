# Bluehouse Clinic — Development 12

This package is the reconstructed and verified Development 12 handoff. It was rebuilt from the available Development 9 archive because the earlier file labelled Development 12 was found to contain Development 9 files. The public marketing site is the launch focus; unfinished booking and staff/admin functions remain disabled.

## What is included in this handoff
- Responsive public clinic website with phone, WhatsApp enquiry and address-search links.
- Clinic-approved public details only; no invented services, testimonials, clinic photographs or opening days.
- Clear photo placeholders awaiting real clinic-approved images.
- Static marketing deployment configuration with no database requirement.
- Existing security/availability groundwork retained but not exposed as live booking or admin features.
- Automated tests and syntax checks.

# Bluehouse Clinic — development and deployment foundation

This project keeps the existing multi-file patient website and local Node/SQLite preview, and adds a Cloudflare Workers + D1 deployment foundation for continuous delivery.

## Cost-first launch strategy (Development 10)
The clinic should not commit to recurring software or advertising bills before the website demonstrates that it can generate enquiries. Start with the smallest useful launch:

- **Hosting:** use the separate static-assets-only config `wrangler.marketing.toml` and Cloudflare Workers Free initially, with its free `workers.dev` address. This static deployment has no Worker code or D1 database binding. Current published allowance is 100,000 requests/day; do not upgrade simply for appearance. Review usage and limits before launch.
- **Database:** do not activate a paid database or collect patient records for the first marketing-only release. Use a generic WhatsApp click-to-chat; the website has no patient enquiry form and collects no patient details. D1 can remain staged until secure booking is actually needed.
- **Domain:** optional at first. A custom `.com` domain can be purchased later when the clinic approves the exact name and budget. No domain is assumed to be owned.
- **Email:** defer paid mailbox and transactional email services. The first version does not send automated email.
- **Marketing:** begin with free Google Business Profile, accurate clinic details, real clinic photos, useful doctor-reviewed information, and a properly configured WhatsApp Business contact. No paid ads are included in the initial plan.
- **Analytics:** start with a simple weekly tally of enquiries and confirmed visits maintained by reception. No tracking pixels, paid analytics or patient-health tracking are included.

Cloudflare currently lists Workers Free at $0/month with 100,000 requests/day. The marketing-only site does not need D1 at all. These limits can change; check the official [Workers pricing](https://www.cloudflare.com/plans/developer-platform/) and [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/) before launch. Google says Business Profiles are free to create/manage, and WhatsApp Business is free to download with some optional paid features. [Google Business Profile](https://support.google.com/business/answer/2911778) · [WhatsApp Business](https://play.google.com/store/apps/details?id=com.whatsapp.w4b).

**Expected initial recurring platform spend: $0/month** while using free hosting and the temporary platform URL, excluding internet/data costs and any optional custom domain. This is a cost-minimising starting point, not a guarantee that every optional feature or future usage will remain free.

## Important production status
The Cloudflare Worker and D1 schema are an initial migration foundation, not a finished or approved patient-booking system. Public booking writes and feedback submissions intentionally return `503`. All owner sign-in endpoints are also disabled: the earlier email-link-only flow has been shut off because it does not satisfy the required passkey plus separate passphrase design. Admin APIs remain closed even if a legacy session cookie is present. A read-only availability endpoint calculates candidate slots, but does not reserve them. Authentication, overlap-safe booking transactions, cancellation/rescheduling links, reminders, email delivery, audit writing, exports, backups and operational tests remain launch gates. Do not deploy this as a live booking service or enter real patient data yet.

## Local preview
Requires Node.js 22.5+ (Node 24 recommended). Run `npm start` and open `http://127.0.0.1:3000`. The local SQLite server is a static/health-check prototype only. It binds to 127.0.0.1 and must not be exposed publicly. Appointment submission, feedback submission and staff-record endpoints return disabled responses; do not enter real patient information.

## Cloudflare setup (adult account owner / clinic owner)
1. For the marketing-only website, use `npm run cf:dev:marketing` and `npm run cf:deploy:marketing`; this deploys static assets only and does not need D1. The full-stack Worker/D1 steps below are future work, not part of the low-cost marketing launch.
2. When secure online booking is genuinely required, create separate production and staging D1 databases in the clinic owner's Cloudflare account.
3. Replace the two placeholder `database_id` values in `wrangler.toml` with the IDs returned by Cloudflare.
4. Install dependencies with `npm install`.
5. Apply the staging migration and deploy staging: `npm run db:staging`, then `npm run cf:deploy:staging`.
6. Test staging. Apply production migration and deploy only after the security and acceptance checklist is passed.
7. Connect the Git repository to Cloudflare Workers Builds for automatic deployments. Protect the production branch; merge reviewed changes into staging first, then promote to production.
8. Configure secrets in Cloudflare's protected dashboard/secret store. Never put passwords, API keys, private tokens or patient data in source control or chat.

## Database
D1 migrations live in `migrations/`. Production and staging must use separate database IDs. The schema includes appointment types, weekly availability, blocked dates, booking configuration, appointments and private-by-default feedback. `GET /api/availability?date=YYYY-MM-DD&typeId=...` is read-only and returns 15-minute-start candidates that fit the appointment duration. It checks the configured daily limit and existing confirmed appointments for time overlap. The clinic must configure real appointment types and weekly hours before this endpoint can return slots. No slot is reserved by this endpoint; booking writes remain disabled.

## Security and launch gates
- Implement individual doctor/staff accounts, owner passkey plus separate passphrase, recovery codes, staff email/passkey verification without authenticator apps, granular permissions, 30-minute staff idle timeout and revocable sessions.
- Add doctor-issued individual daily staff authorisation codes, expiry at midnight Africa/Lagos, and immutable audit events.
- Implement authenticated doctor-controlled availability, appointment durations and daily limits; atomic slot reservation; secure patient management links; 24h/2h reminders; 6h cancellation cutoff; automatic no-show marking with an appropriate grace period.
- Add a privacy notice, lawful basis/consent review, retention and deletion workflows, least-privilege access, encryption, security monitoring and tested restore procedures before real patient data is used.
- Use verified clinic details and doctor-approved evidence for all professional claims. The doctor’s actual portrait will be supplied later. Never present generated clinic illustrations as real premises or people.

## Dashboard design preview
Open `preview/dashboard.html` directly in a browser, or use the in-chat preview supplied with this development milestone. It is a visual prototype with illustrative sample data only. It does not authenticate users, read patient data, save changes, or connect to the production database. Never enter real patient information into the preview.

## Development 4 — availability calculation tests
The availability calculation has been extracted into a pure helper and is now covered by Node's built-in test runner. Run `npm test`. The current automated suite covers impossible dates, 24-hour time validation, fitting full appointment durations into opening windows, overlap exclusion, back-to-back boundaries, same-day minimum notice, duplicate windows and Lagos-time conversion. These are unit tests of the calculation logic, not end-to-end tests against a deployed D1 database. The booking write endpoint remains deliberately disabled.

## Development 5 — historical doctor sign-in experiment (disabled in Development 8)

An earlier iteration implemented a one-time email-link login. That flow was not sufficient for the clinic owner's required security design, which calls for a passkey/security key plus a separate passphrase and recovery codes. Development 8 disables both email-link endpoints; they cannot create a session. The old login-token/session tables remain in the migration history for traceability, but the current Worker does not use them to authenticate anyone. Do not configure the old `DOCTOR_EMAIL`, `MAIL_FROM` or `BREVO_API_KEY` values for this build.

## Development 6 — staff access-control and audit foundation

This milestone adds migration `0003_staff_access_and_audit.sql` and tested pure access-control helpers:

- Individual staff identities, granular permission grants and revocable staff-session records.
- Hashed daily staff authorisation-code records, scoped to a clinic-local date and expiring at Lagos midnight.
- Append-only audit-event storage, protected by database triggers against update and delete.
- Metadata tables for future owner passkeys and single-use recovery codes. These tables are not a working WebAuthn implementation.
- Explicit permission checks: a staff change requires both the exact permission and a valid daily authorisation code.
- Safer cookie parsing for malformed percent-encoding, and atomic rate-limit counter updates to avoid a concurrent read/write race.

### Still deliberately disabled

No staff login, passkey ceremony, passphrase verification, recovery-code workflow, daily-code issuance/verification endpoint, permission-management API, appointment mutation, or audit-event writer is enabled in this milestone. The owner email-link login remains a temporary foundation only and does not meet the final passkey + separate passphrase requirement. Do not use it for real patient records. All protected dashboard operations remain disabled. The schema and helper tests are not a security certification; a maintained WebAuthn implementation and independent security review are still required before launch.

Run `npm test` to execute the automated unit tests. Apply migration 0003 only to disposable local/staging databases while reviewing the schema; do not apply migrations to a live clinic database until the owner-approved deployment plan and backups are in place.


## Development 7 — prototype data-safety lockdown

This milestone closes a security gap in the earlier local prototype. The old shared `ADMIN_KEY` staff endpoint has been removed from the active request flow, the staff page no longer asks for a shared key, and all local prototype write routes for appointments and feedback now return `503`. Staff API routes return `501`. The local server binds only to `127.0.0.1` instead of listening on every network interface. These controls prevent the unfinished local preview from being mistaken for a usable clinic records system.

The local SQLite file is still created for compatibility with the prototype's existing schema, but the current preview server does not accept new appointment or feedback records and does not expose staff-record operations. Existing local database files should be treated as sensitive and not shared. Production booking and staff operations remain disabled until the complete authentication, authorisation, booking transaction, notification, privacy and recovery requirements have been implemented and tested.


## Development 8 — production Worker write and authentication lockdown

A review of the Cloudflare Worker identified two routes that were still more permissive than the local prototype: email-link authentication could create a doctor session despite not meeting the agreed owner-authentication design, and public feedback submissions could write to D1 before the privacy/consent and abuse-prevention controls were complete. Development 8 closes both paths.

- Both legacy `/api/auth/*` endpoints now return `503`; they cannot create a session or set an authentication cookie.
- `/api/admin/session` always reports unauthenticated; other protected admin operations return `503`, even if a legacy session cookie is supplied.
- Logout can clear a stale cookie without depending on a database lookup.
- Public `POST /api/feedback` now returns `503`; the read-only, consent-approved reviews endpoint remains separate.
- Added Worker-level regression tests for these boundaries and cross-origin auth rejection.

This milestone intentionally does **not** implement passkeys. SimpleWebAuthn documents compatibility with Cloudflare Workers and provides registration/authentication verification primitives, but actual ceremony implementation, challenge storage, credential persistence, passphrase verification, recovery, origin/RP-ID configuration and end-to-end tests still need to be completed. See the official [SimpleWebAuthn server documentation](https://simplewebauthn.dev/docs/packages/server) and [Cloudflare Workers Web Crypto documentation](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/). Do not interpret compatibility as proof that this clinic implementation is already secure.

Run `npm test` before every handoff. The suite is still automated application testing, not an independent security audit or production approval.

## Development 9 — repeatable security checks and CI

This milestone adds a GitHub Actions quality workflow that runs on pushes and pull requests targeting `main`, using Node.js 22 and 24. It checks JavaScript syntax and runs the Node test suite. The workflow has read-only repository permissions and does not deploy, access secrets, or touch a clinic database.

Additional Worker regression tests verify security headers on both success and error responses, no-store caching on auth responses, rejection of cross-origin auth requests without permissive CORS headers, fail-closed handling of unknown admin paths, and absence of an unauthenticated staff API. Run `npm run check` and `npm test` locally before sharing changes.

These checks improve repeatability; they are not a penetration test, independent security audit, accessibility audit, clinical validation, or production approval. The production Worker still has no enabled owner authentication, staff login, patient-data write, appointment booking, or feedback submission. Do not deploy this build for live clinic operations or enter real patient data.

To enable CI, place the project in a Git repository hosted by GitHub and push the `main` branch. The workflow only runs checks. Deployment must remain a separate, manually reviewed release process until staging and production protections, database backups, migration verification, and rollback have been proven.

## Independent AI review handoff

`AI_REVIEW_BRIEF.md` contains a bounded review prompt for a second AI or human reviewer. It requests separate security/correctness and frontend/accessibility reports, exact source references, and non-destructive test ideas. You can upload the complete ZIP plus that brief to another AI that supports project/file uploads. Do not upload secrets, database exports, real patient information, or private owner credentials. Treat another model's findings as suggestions that must be verified against the source and tests; a second AI is not a substitute for a qualified security review.


## Development 10 — conversion-first, cost-controlled marketing site

This milestone changes the public site from a non-working appointment submission form to a transparent, generic WhatsApp click-to-chat. There is no patient enquiry form, and the website does not collect names, appointment preferences or health details. When a verified public number is configured in `public/clinic-config.js`, the site opens WhatsApp with a generic greeting only; it does not put visitor data into the link. If the number is blank or invalid, the site explains that no message was sent. The visitor chooses what to share in WhatsApp, and reception must confirm any appointment directly.

The fake placeholder phone number was removed from links. Phone and WhatsApp actions now remain inactive until real clinic-owned contact details are configured. The generic Maps search was removed because the exact street address and map pin are not yet verified. The doctor's name was corrected to Dr. Ovie Edemadide; unverified qualification and experience placeholders were removed. External Google Fonts downloads were removed in favour of system fonts to reduce external requests and improve resilience. Basic Open Graph metadata and local search wording were added.

The initial launch strategy now defers paid Workers, paid email, paid analytics, paid advertising and database-backed patient booking. Use Cloudflare's free tier and a `workers.dev` address initially, a free Google Business Profile, real clinic photography and WhatsApp Business. A custom domain can be added later if the owner approves the cost. The site is still not a live booking system and must not be presented as one.

### Owner configuration before publishing
1. Confirm the clinic's WhatsApp Business number and enter it in `public/clinic-config.js` as digits only, country code included (Nigeria: `234` + 10 digits).
2. Confirm the clinic phone number, exact address, opening hours, map pin, current services and the doctor's approved public biography. Do not guess these.
3. Replace illustrative clinic images with real clinic photographs only when the owner has permission to use them; retain clear labels until replaced.
4. Ensure reception can answer WhatsApp enquiries reliably and explain that requests are not confirmed until staff reply.
5. Do not add online booking writes, patient records, analytics trackers or paid integrations until the clinic has approved the cost and privacy/security controls.

This marketing-first handoff is not a secure patient booking workflow. The site itself collects no patient information. Visitors should avoid sending symptoms, diagnoses, test results or other sensitive health information through WhatsApp until the clinic explains its approved private communication process.


### Separate static marketing deployment
`wrangler.marketing.toml` is intentionally assets-only: it has no `main` Worker entrypoint and no D1 binding. Use `npm run cf:dev:marketing` for local Cloudflare preview and `npm run cf:deploy:marketing` for a static marketing deployment on the free Workers plan. Do not use the full-stack `wrangler.toml` for the initial marketing launch; that configuration is retained for the later secure booking backend.


## Current public clinic details
The public marketing configuration now uses the clinic-supplied phone/WhatsApp number 0806 060 6287, address No. 34 Warri/Sapele Road, Uvwie LGA, Delta State, Nigeria, and opening time 8:00 AM. Closing time and operating days remain unspecified. The doctor description uses the wording supplied for publication; no additional degree, registration number or specialty has been invented. Real photographs are still pending.

The marketing site remains static and database-free to minimise recurring costs. Do not enable paid services or advertising without the clinic owner's approval.

## Development 12 — video-informed visual redesign

The two user-supplied design videos were reviewed and applied as design guidance. The public homepage has been rebuilt around a restrained, editorial healthcare identity: strong typography, a distinctive Bluehouse monogram, clear location and contact hierarchy, and a simpler mobile layout. Motion is limited to small transitions and accessible reveal effects; reduced-motion preferences are respected. There are no autoplay videos, stock clinic photographs, emoji icon sets, fake dashboards, fabricated metrics, or repeated generic feature-card grids.

The previous illustrative clinic interior images have been removed from the public page. The doctor's portrait remains a clearly marked placeholder until the clinic supplies an approved photograph. A custom location illustration is labelled as an illustration and is not represented as a live map or verified pin.

The public page now avoids listing unconfirmed clinical services, publishing draft health articles, or displaying a blank testimonial section. Visitors are directed to reception to confirm what care is currently available. The page shows only the clinic details supplied for publication: phone/WhatsApp 0806 060 6287, No. 34 Warri/Sapele Road, Uvwie LGA, Delta State, Nigeria, opening time 8:00 AM, and the supplied description of Dr. Ovie Edemadide as a reliably certified medical practitioner with over 20 years of experience. No closing time, operating days, specific qualification, registration number, or specialty has been invented.

The website remains static and database-free for the initial marketing launch. WhatsApp opens a generic enquiry message; it does not create or confirm an appointment, and the website does not collect patient information. The Google Maps link searches the supplied address; the exact pin still needs clinic confirmation. The current contact configuration is based on the clinic-supplied number and must be tested on the clinic's own devices before public launch.
