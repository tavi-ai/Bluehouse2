# Bluehouse Clinic — independent AI review brief

This project is an unfinished clinic website prototype. It is **not approved for production** and must not receive real patient data.

## How to review

Give this file and the complete project ZIP to an independent reviewer. Ask it to inspect the actual source files, not just this brief. The reviewer must not assume a feature works because a README says it does. It should cite exact file paths and line numbers for every finding, distinguish confirmed defects from questions, and never invent test results.

## Task A — security and correctness review

Act as a cautious senior application-security reviewer. Inspect the Worker, local prototype server, SQL migrations, authentication helpers, access-control helpers, tests, and deployment configuration.

1. Find routes that might expose or modify patient, appointment, staff, feedback, authentication, or clinic configuration data.
2. Check whether any route can accidentally bypass the intentional disabled-state controls.
3. Review CORS/origin checks, cookies, security headers, request parsing, rate limiting, error handling, logging, and caching.
4. Review SQL constraints, foreign keys, indexes, migration ordering, and append-only audit protections.
5. Inspect appointment availability logic for date/time-zone boundaries, daily limits, and overlapping intervals. Do not claim that read-only availability reserves a slot.
6. Check package scripts, CI workflow permissions, deployment environments, and production/staging separation.
7. Identify missing tests and propose safe, reproducible tests that do not require real patient data or production credentials.

For each finding provide: severity (Critical/High/Medium/Low/Informational), exact file and line(s), why it matters, a reproducible non-destructive test, and a minimal fix. Do not edit files or enable disabled routes.

## Task B — frontend and accessibility review

Review the existing public clinic website and preview pages as a design and accessibility reviewer.

1. Assess visual hierarchy, consistency, mobile responsiveness, keyboard navigation, focus visibility, contrast, form labels, error states, loading states, and reduced-motion behavior.
2. Identify content that appears fabricated or unverified, including doctor credentials, testimonials, clinic details, opening hours, contact information, or photos.
3. Recommend a restrained, professional visual system appropriate for a small clinic in Warri, Nigeria.
4. Do not invent the doctor's biography, credentials, services, fees, opening hours, patient reviews, or contact details.
5. Provide specific page-by-page improvements and explain which changes are essential versus optional.

Do not redesign the website by replacing the existing multi-file architecture with a single static HTML file. Do not introduce paid services or dependencies without explaining their cost and purpose.

## Required final report

Return two separate reports (security/correctness and frontend/accessibility), followed by:

- Confirmed blockers before any production use.
- Important issues that automated tests currently miss.
- The five highest-priority fixes, ordered by risk.
- Any assumptions that could not be verified from the repository.
- A clear statement that passing the current test suite is not a security certification.

Do not ask for or expose passwords, API keys, database credentials, patient records, or other secrets. Do not attempt to access external systems or deploy the project.
