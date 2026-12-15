# iJobConnect: AI prompt playbook

Fifteen phases, from an empty repository to a production system and a pilot. Each phase has one prompt that you paste into an AI coding assistant (Claude or similar), and a short checklist to confirm before moving on.

## How to use this playbook

1. Start every phase with the **Master context** prompt, then paste that phase's prompt. Never skip the master context: the assistant forgets the project between sessions.
2. Replace `[CURRENT STATE]` with the handoff summary from the previous phase (see "Handoff prompt" at the end).
3. Work in a git branch per phase. Run the tests and the checklist. Merge only when the checklist passes.
4. If the assistant cannot do something, make it say so. The master context tells it to ask instead of guessing.
5. Phase 1 (design system and Home page) is already done in the project zip; Phase 0 is partly done. Use their prompts to extend or to redo them.

---

## Master context (paste first, every time)

```text
You are a senior full-stack engineer on iJobConnect, a research project that is
becoming a production app. Work carefully and explain trade-offs briefly.

PRODUCT
iJobConnect is a mobile-first web app that connects unskilled and semi-skilled
daily-wage workers in Nigeria (bricklayers, painters, carpenters, plumbers,
electricians, tilers, cleaners, loaders) to daily jobs near them. Users:
job seekers, employers (households, small businesses, contractors), and admins.
The matching engine uses AI-assisted scoring on worker skills, availability,
job requirements and location. Study area for the pilot: Abakaliki, Nigeria.
Many users have low-end phones, weak networks, little data, and low literacy.

STACK (fixed)
MongoDB (Mongoose), Express.js, React 18 (Vite), Node.js 22, Tailwind CSS v4.
Hosting: Render (API), MongoDB Atlas (database), DigitalOcean (React build).
Languages: English and Nigerian Pidgin (i18n from the start).

DECISIONS
- Accounts use email + password. Email is verified with a 6-digit code.
- A phone number is collected as a contact detail but is NOT used for login or
  verification yet. SMS comes later when the platform scales, so put all
  messaging behind a provider interface (email now, SMS later).
- Notifications: in-app and email now.
- Matching v1: fixed weights, cosine similarity on a fixed skill list,
  Haversine distance, availability overlap, radius r and top-k are settings.
- Design: signboard look (signal yellow, ink, cobalt, leaf green), fonts
  Alfa Slab One (headings) and Atkinson Hyperlegible (body).

CODE RULES
- Small, readable modules; no dead code; no secrets in git; env validated at start.
- Validate every input on the server. Never trust the client.
- Every feature has tests. Every API route has a documented request and response.
- Accessibility: touch targets of 44px or more, visible focus, labels on inputs,
  works at 360px width, no horizontal scrolling.
- Performance: keep the JavaScript bundle under 200 KB gzipped; lazy-load routes.
- Log an evaluation event for key user actions (the research needs real data).

HOW TO WORK
- If a requirement is unclear or a library API is uncertain, ask or check the
  documentation instead of guessing. Do not invent package names or options.
- Before writing code, list the files you will create or change.
- After writing code, give: how to run it, how to test it, and what is NOT done.
- Do not change decisions above without asking.
```

---

## Phase 0: Repository foundation and tooling

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: a clean monorepo that every later phase builds on.

Do:
1. Monorepo with client/ and server/ (npm workspaces or two packages) and a root README.
2. ESLint and Prettier for both packages, shared config, and an .editorconfig.
3. Husky with lint-staged: lint and format on commit.
4. Server: .env.example, a config module that validates env vars with zod and
   fails fast with a clear message.
5. GitHub Actions: on every pull request install, lint, test and build both packages.
6. Conventional commit message guide and a pull request template with the
   definition of done from the master context.
7. A docs/ folder with architecture.md (one page) and decisions.md (a log of decisions).

Deliver: the file list, commands to run, and what is not done.
Done when: a fresh clone runs `npm install`, lint and build with no errors, and CI is green.
```

Check: fresh clone builds; CI green; secrets absent from git history.

---

## Phase 1: Design system and Home page

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: a small Tailwind design system and the Home page. (A first version exists
in client/; refine it, do not restart.)

Do:
1. Tailwind v4 theme tokens in src/index.css (colors, fonts, spacing).
2. Reusable components in client/src/components/ui: Button (primary, outline,
   danger), Field (label, hint, error), TextInput, Select, Card, Alert, Spinner,
   EmptyState, Modal. Each is accessible and documented with a short comment.
3. Home page as in the wireframe: header with language selector, hero on a
   painted job board, two role buttons, six menu tiles, jobs near you,
   how it works, footer, phone bottom navigation.
4. i18n for English and Pidgin with a missing-key warning in development.
5. Route placeholders for pages not built yet.
6. A /dev/ui route (development only) that shows every UI component.

Constraints: no UI library other than Tailwind; inline SVG icons; bundle under 200 KB gzipped.
Done when: Home passes a Lighthouse mobile run with accessibility 95+ and
performance 90+, and looks right at 360px, 768px and 1280px.
```

Check: Lighthouse scores; Pidgin text reviewed by a native speaker; keyboard-only use works.

---

## Phase 2: Backend foundation

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: a production-shaped Express API with no business features yet.

Do:
1. Structure: src/{config,routes,controllers,services,models,middleware,utils}, tests/.
2. App factory (createApp) separate from the server start, so tests can import it.
3. Middleware: helmet, CORS from an allow-list, JSON body limit, request id,
   structured logging (pino), rate limiting, centralized error handler that returns
   one error shape: { error: { code, message, details? } }.
4. Validation helper using zod for body, query and params.
5. Mongoose connection with retry, graceful shutdown, and a health route that checks the database.
6. Test setup: Jest (or Vitest) + Supertest + mongodb-memory-server.
7. API versioning under /api/v1 and an OpenAPI file started in docs/openapi.yaml.

Deliver: files, how to run and test.
Done when: tests cover the health route, a validation error, a 404 and the error handler.
```

Check: no stack traces leak to clients; logs are JSON; tests run offline.

---

## Phase 3: Accounts (email and password)

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: secure accounts for job seekers, employers and admins using email.

Do:
1. User model with a role (job-seeker, employer, admin), name, email (unique,
   lowercase), phone (optional, stored but not verified), passwordHash,
   emailVerified, area, status, timestamps.
2. Register: role, name, email, phone, password, area. Hash with argon2id
   (or bcrypt cost 12). Send a 6-digit verification code by email.
3. Verification codes: store only a hash, expire in 10 minutes, at most
   5 attempts, resend cooldown of 60 seconds.
4. Login: email + password; short-lived access token (15 minutes) and a rotating
   refresh token in an httpOnly Secure cookie. Design cookie settings for client
   and API on different hosts (prefer subdomains of one domain so cookies are same-site).
5. Logout, refresh, forgot password and reset password (single-use token that expires).
6. Messaging provider interface: send(to, template, data). Implement an email
   provider with Nodemailer and SMTP settings from env; in development print the
   email to the console. Leave an SMS provider stub that throws "not enabled".
7. Rate limits on register, login, code requests; account lockout after repeated failures.
8. Roles middleware. Admin accounts are created by a script, never by the public form.
9. Tests: happy paths, wrong password, expired and reused codes, rate limits, role checks.

Security: no user enumeration (same response for unknown email), constant-time
comparisons, no passwords or tokens in logs.
Done when: all tests pass and the docs/openapi.yaml entries exist.
```

Check: try to break it (replay a code, reuse a refresh token); emails render in plain text and HTML.

---

## Phase 4: Frontend authentication and app shell

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: working registration, verification and login screens connected to the API.

Do:
1. API client (fetch wrapper) with automatic refresh on 401, error mapping, and
   a request timeout. No tokens in localStorage.
2. Auth context and protected routes by role.
3. Screens: Register (role selector, name, phone, email, password, area; as in the
   wireframe, with email now required), Verify email (6 digits, resend with
   countdown), Login, Forgot and Reset password.
4. Every screen has loading, error and success states, works at 360px, and is
   translated into English and Pidgin.
5. Form handling with client-side validation that matches the server rules.
6. Redirect after login by role: job seeker to Jobs, employer to Post a job, admin to Admin.
7. Component and integration tests for the forms; one Playwright test for register,
   verify, login.

Done when: a new user can register, verify (code read from the dev console),
log in and log out on a throttled 3G profile.
```

Check: screen reader labels, error messages are plain language, password hints appear.

---

## Phase 5: Profiles and availability

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: the data the matching engine needs from workers and employers.

Do:
1. A fixed skills taxonomy (seed file): trade, skill name, synonyms in English
   and Pidgin. Endpoint to list it.
2. Job seeker profile: skills (from taxonomy), experience years, travel radius
   (km, 1 to 30), location as GeoJSON Point (2dsphere index), area name, and
   availability slots (day of week, start, end).
3. Employer profile: business type, address.
4. Endpoints: get and update my profile, with validation and ownership checks.
5. Screens: Job seeker profile with skills chips, available days, working hours,
   travel radius and a location picker (use the device location with a clear
   permission message, and a typed-area fallback if denied). Employer profile.
6. Privacy: employers never see a worker's exact location, only the distance.
7. Tests for the endpoints and for the availability validation (no overlapping or
   inverted slots).

Done when: a worker can complete a profile in under 3 minutes, and location
fallback works when permission is denied.
```

Check: wireframe parity; the saved GeoJSON has longitude first, latitude second.

---

## Phase 6: Jobs

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: employers can post and manage daily jobs.

Do:
1. Job model: employerId, title, description, requiredSkills (from taxonomy),
   workersNeeded, payPerDay (naira), startTime, endTime, location (GeoJSON,
   2dsphere), address text, status (open, matched, confirmed, closed, expired).
2. Endpoints: create, list mine, get, update (only while open), close, and a
   scheduled job (node-cron or a Render cron) that expires jobs past endTime.
3. Validation: start in the future, end after start, pay within sensible bounds,
   at least one skill.
4. Screens: Post a job (title, skills, workers needed, pay per day, date and time,
   site location with map preview or pin), My jobs list with status.
5. Rate limit job posting per employer; admin can flag or remove a job.
6. Log events: job_posted, job_closed, job_expired.
7. Tests for validation, ownership, status changes and expiry.

Done when: an employer posts a job in under 2 minutes and sees it in My jobs.
```

Check: dates handled in Africa/Lagos time and stored in UTC; no job can be edited after it is matched.

---

## Phase 7: Matching engine

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: the AI-assisted matching engine, tested and fast. This is the core of the paper.

Do:
1. A pure, well-documented module services/matching with these steps:
   a. Filter: workers within radius r of the job (MongoDB $geoNear on the
      2dsphere index) AND with availability overlapping the job window.
   b. Score: Score = a*S_skill + b*S_avail + c*S_dist + d*S_req, where
      S_skill = cosine similarity of skill vectors, S_avail = share of the job
      window covered by the worker's available hours (0 to 1), S_dist = decreasing
      function of Haversine distance (0 at radius r), S_req = experience and other
      requirements fit (0 to 1).
   c. Rank by score and return the top k with a score breakdown.
2. Weights, r and k are settings (database or config), with defaults
   a=0.4, b=0.2, c=0.3, d=0.1, r=10 km, k=5. Validate that weights sum to 1.
3. Deterministic and explainable: return the breakdown for each score.
4. Unit tests for each score term with hand-calculated expected values, plus
   edge cases (no candidates, ties, worker at the exact radius).
5. A seed script that generates 5,000 synthetic workers and 500 jobs around
   Abakaliki for testing only (flagged as synthetic, never used for results).
6. A benchmark script; target under 300 ms for one job against 5,000 workers.
7. Write docs/matching.md describing the method exactly as implemented, so the
   paper can describe it accurately.

Do not claim machine learning in v1. Learned weights come in Phase 14.
Done when: tests pass, the benchmark meets the target, and docs/matching.md is complete.
```

Check: recompute three scores by hand; make sure the paper's formula matches the code.

---

## Phase 8: Offers, notifications and the job search screens

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: the full offer flow between a job and workers, with notifications.

Do:
1. Match model: jobId, workerId, score, breakdown, status (offered, accepted,
   declined, expired, confirmed, completed), a timestamp for each status, ratings.
2. When a job is posted, run the matching engine and create offers for the top k
   workers. If a worker declines or an offer expires (for example after 2 hours),
   offer to the next ranked worker, until the needed number of workers is confirmed.
3. Endpoints: my offers, accept, decline, employer confirm, list matched workers
   for a job, complete a job.
4. Notifications: in-app (list, unread count, mark read) and email through the
   provider interface. Never send private data in an email.
5. Screens: Jobs near you (search and filters), Offers list with Accept and
   Decline and the match score, employer view of matched workers with confirm.
   Poll for new offers every 30 seconds when the tab is visible (simple first).
6. Log events: offer_sent, offer_accepted, offer_declined, worker_confirmed.
7. Tests: the whole flow, concurrency (two workers accept the last place), expiry.

Done when: the sequence and activity diagrams in the paper match the behavior.
```

Check: two people accepting the last slot at once gives one winner (use atomic updates).

---

## Phase 9: Admin, ratings and reports

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: trust and oversight.

Do:
1. Admin dashboard (web, desktop friendly): summary tiles (registered users, jobs
   posted today, matches made today, approvals pending), verification queue,
   flagged job postings.
2. Verification: users can submit an ID document (store files in object storage,
   private, size and type limits, virus scan if available); admin approves or
   rejects with a reason. Show a verified badge.
3. Ratings: after a completed job, each side rates the other from 1 to 5 with an
   optional short comment; show averages; prevent duplicate and retaliatory ratings
   where possible.
4. Reports: registrations, jobs, matches and placements by day and trade, with
   CSV export.
5. An audit log of every admin action.
6. Tests for permissions: a non-admin can never reach admin routes or documents.

Privacy: ID documents are visible only to admins, deleted on request, and never
logged or emailed.
Done when: an admin can approve a user, remove a job, and export a report.
```

Check: try accessing another user's document by guessing an id.

---

## Phase 10: Evaluation instrumentation and data export

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: collect the evidence for Section 4 of the paper from the real app.

Do:
1. An events collection: type, userId (pseudonymous id), jobId, matchId, timestamp,
   metadata. Make sure every event in the evaluation plan is logged exactly once.
2. A short in-app survey: after a completed job, ask 3 questions (easy to use,
   found work faster, trust), and a 10-question System Usability Scale at day 7.
3. Scripts (scripts/export/*.js) that produce CSV files: time-to-confirm per job,
   offer acceptance rate, share of confirmed workers who were in the top k, survey
   answers, uptime counts. Exports contain no names, emails or phone numbers.
4. A separate flag on synthetic data so it can never enter an export.
5. Notebook or script (Python or Node) that computes the descriptive statistics
   and the baseline comparison, and prints a table ready for the paper.
6. Document in docs/evaluation.md exactly how each number is computed.

Done when: a test dataset produces every table and figure input needed for Section 4.
```

Check: recalculate one metric by hand from the raw events.

---

## Phase 11: Quality and hardening

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: bring the app to production quality before any real user touches it.

Do:
1. Test review: measure coverage; add tests for the riskiest code (auth, matching,
   offers, admin). Add Playwright end-to-end tests for the three main journeys
   (job seeker, employer, admin).
2. Security review against the OWASP Top 10: injection (including NoSQL operators
   in input), broken access control, rate limits, CORS, headers, dependency
   audit, secrets. List each finding and fix it.
3. Accessibility audit with axe and a keyboard and screen reader pass.
4. Performance: Lighthouse on mobile with throttled 3G; fix anything under target;
   code-split routes; compress; cache static assets.
5. Load test the API with k6 or autocannon (for example 50 concurrent users) and
   report results.
6. Error handling review: friendly messages in English and Pidgin, no blank screens,
   offline message when the network drops.
7. Data protection: consent text and privacy notice (aligned with the Nigeria Data
   Protection Act 2023), data export and deletion for a user.

Deliver: a hardening report with findings, fixes and anything left.
Done when: no high or critical findings remain and the end-to-end tests pass in CI.
```

Check: have someone who did not build it try to break it.

---

## Phase 12: Deployment and operations

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: a repeatable, monitored production deployment.

Do:
1. Environments: staging and production, each with its own Atlas database and
   env vars. A checklist of every env var and where it is set.
2. API on Render: build and start commands, health check path, auto-deploy from
   main (production) and a staging branch. Avoid cold starts during the pilot.
3. Database on MongoDB Atlas: least-privilege database user, network access rules,
   indexes created by a migration script, and a backup plan (scheduled mongodump
   to object storage if the plan has no automated backups).
4. React build on DigitalOcean (static hosting): single-page app fallback so
   deep links such as /offers work, long cache for hashed assets, HTTPS.
5. Custom domain with subdomains of one domain (app. and api.) so auth cookies are
   same-site; correct CORS and cookie settings.
6. Email delivery: SMTP provider configured with SPF, DKIM and DMARC so
   verification codes reach inboxes; test with Gmail and Yahoo.
7. Monitoring: error tracking (for example Sentry), uptime checks on /api/health,
   alerts to the team, and log retention.
8. CI/CD: tests then deploy; a manual approval for production; a rollback guide.
9. A runbook: how to deploy, roll back, restore a backup, rotate a secret, and
   what to do when the site is down.

Done when: a change merged to main reaches production safely, and a restore from
backup has been tested once.
```

Check: verification email lands in the inbox, not spam; deep links work after a refresh.

---

## Phase 13: Pilot readiness

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: everything needed to run the pilot in Abakaliki and gather clean data.

Do:
1. Consent flow: a plain-language consent screen at registration (English and
   Pidgin), stored with a timestamp and version. Users can withdraw and delete their data.
2. Assisted registration mode for field researchers: a researcher can register a
   worker who has no email yet (using a researcher-owned, labelled email alias or
   a managed address), and the app records that the account was assisted.
   Report how many accounts needed help; this is a limitation to state in the paper.
3. Onboarding hints in the first session; a Help page with short guides; a
   feedback button on every screen.
4. A pilot admin page: number of active users, jobs, matches, and a data
   quality check (events missing, duplicate accounts).
5. Real data separated from synthetic and test data; production seeded with the
   skills taxonomy only.
6. Baseline measurement tools: a short form to record time-to-secure-work at
   roadside points before the pilot, entered by researchers.
7. A training sheet and a one-page quick start for users and employers.

Done when: a researcher can onboard a new worker and a new employer in 10 minutes
and the data export runs cleanly on test pilot data.
```

Check: ethics and consent steps approved by your supervisor or ethics contact.

---

## Phase 14: After the pilot: scaling

```text
[MASTER CONTEXT]
[CURRENT STATE]

Goal: use the pilot findings to scale. Choose only the items the evidence supports.

Candidates (each as its own small change):
1. SMS: implement the SMS provider behind the existing messaging interface (choose
   after comparing price, sender-ID registration and delivery on Nigerian networks);
   phone verification and SMS offers as a second channel.
2. Learned weights: use accept and decline outcomes to tune the matching weights
   (for example logistic regression), evaluated offline against the fixed-weight
   baseline; keep the fixed weights as a fallback and record every model version.
3. Progressive Web App: installable, cached shell, offline message, background sync
   for drafts.
4. Payments: in-app payment records or a payment provider, with receipts.
5. More languages and voice or icon-led flows for low-literacy users.
6. Multi-city rollout: city and area management, admin per city.
7. Reliability: autoscaling, a read replica, cost monitoring.

For each item you pick: a short design note, the change, tests, and a plan to
measure whether it helped.
```

---

## Handoff prompt (end of every phase)

```text
Summarize the project state for the next session in under 300 words:
- What is built and where (folders and key files).
- API routes that exist (method and path), and database collections.
- Environment variables used.
- How to run the app and the tests.
- Decisions made in this phase and why.
- Known problems and what is NOT done.
Do not include secrets. Format it so I can paste it as [CURRENT STATE].
```

## Review prompt (use before merging any phase)

```text
Review the changes in this branch as a strict senior reviewer. Check: security
(validation, authorization, secrets, injection), correctness against the phase
requirements, test quality, accessibility, performance on low-end phones, and
whether the code matches the decisions in the master context. List problems by
severity (critical, major, minor) with the file and line, and suggest the fix.
Do not rewrite the code unless I ask.
```

## Bug-fix prompt

```text
[MASTER CONTEXT]
Bug: [what you did, what you expected, what happened, browser and phone, any error text].
First explain the most likely cause and how to confirm it. Then propose the
smallest fix and add a test that fails before the fix and passes after it.
```
