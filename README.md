<p align="center"><img src="public/logo.svg" alt="CITYPULSE AI — Smart City Infrastructure" width="420"></p>

> **Brand:** a map pin (every fault has a place) carrying an amber pulse line (the city's live civic health), in the app's teal/amber identity. Assets live in `public/` (`logo.svg`, `logo-dark.svg`, `logo-mark.svg`, favicons, PWA icons).

# CITYPULSE AI — AI-Powered Smart City & Infrastructure Management

**DATUM Society GenAI Mastermind, CUI Sahiwal — Problem Set 01**
Solo entry · Live deployed web app · Registration: 15 Dec 2026 · Final submission: 20 Dec 2026

CITYPULSE AI is a web application that turns citizen photos of civic faults — potholes,
garbage overflow, broken streetlights, drainage/water leaks, illegal parking and other
faults — into a prioritised, trackable work queue for a city authority. A citizen uploads
a photo and drops a map pin; Gemini vision (server-side only) classifies the fault and
rates its severity and safety risk; a transparent 0–100 priority score ranks it against
every other open issue; the authority verifies and assigns it to a department / field
team; the field team resolves it with a photo; and the citizen follows the whole journey
with a tracking code. A predictive module surfaces recurring hotspots, a 30-day outlook
and rough PKR repair-cost estimates so the authority can fix causes, not just complaints.

No hardware is required: photo upload + GPS/map pin replaces cameras and sensors.

## Problem Statement

Pakistani cities such as Sahiwal face damaged roads, potholes, overflowing garbage,
broken streetlights, drainage failures, water leaks, illegal parking and unsafe public
infrastructure. Citizens have no single trusted channel to report a fault with evidence;
authorities cannot easily judge urgency, avoid duplicate complaints, prove a repair was
actually done, or plan preventive work before the next monsoon. CITYPULSE AI closes that
loop: photo evidence → AI detection with confidence and limitations → explainable
priority → verified assignment → AI-verified repair → citizen tracking → predictive,
monsoon-aware planning.

## Live Demo & Video

- **Live app:** https://citypulse-ai-murex.vercel.app
- **GitHub:** https://github.com/SyedSheheryar/citypulse-ai
- **Demo video (3 minutes):** to be added (public Google Drive link) before final
  submission on 20 Dec 2026. Script: [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md).
- **AI transparency:** `/transparency` on the live app ("How our AI decides").

## Modules

### 1. Smart Infrastructure Monitoring
- Citizen report form (`/report`) with English/Urdu labels, photo upload (validated and
  compressed before storage), category, area, description, map pin (Leaflet +
  OpenStreetMap) and optional browser GPS.
- Every report gets a timestamp and a short tracking code (e.g. `CP-7K2QX`).
- **Duplicate detection:** a new report of the same category within ~150 m of an existing
  open issue is merged into that issue as an extra report instead of creating a duplicate;
  the higher report count raises the issue's priority.

### 2. AI Severity & Priority Engine
- Gemini vision analyses the photo server-side and returns strict structured JSON:
  category, severity (1–5), safety risk (1–5), confidence (0–1), visible evidence,
  recommended department, and limitations. The response is validated field-by-field;
  the citizen description is treated as untrusted data (prompt-injection guard).
- **Honest fallback:** if there is no API key, the call times out, or the response is
  invalid, the report is still saved using the citizen's category and is labelled
  **"AI analysis unavailable — manual categorisation"**. AI results are never fabricated.
- **Priority score (0–100)**, shown with a full breakdown on every issue:
  severity 35 + safety risk 25 + location importance 15 + report count 15 + age 10.
  Bands: **Critical ≥ 75 · High ≥ 55 · Medium ≥ 35 · Low < 35**.

### 3. City Operations / Authority Dashboard
- Priority queue (`/dashboard`) with filters (area, category, status, priority band),
  map + list views, and analytics.
- Verify / reject reports, assign a department and field team, and move issues through
  the workflow **reported → verified → assigned → in progress → resolved**.
- Every transition is written to a `StatusEvent` audit timeline, visible to the citizen
  on `/track` via their tracking code.
- Role-based access (citizen / authority / field / public visitor) is enforced
  server-side with 403 responses; nobody can verify or resolve their own report.
- **SLA / overdue badges:** open issues carry age-based SLA targets (Critical 2 days,
  High 5, Medium 10, Low 20); anything older is flagged **Overdue** in the queue.
- **Heatmap toggle** on the dashboard/home/insights maps shows where faults concentrate,
  weighted by priority score.
- **Authority daily briefing:** one click on the dashboard generates an English + Urdu
  briefing (open/Critical/High counts, SLA-overdue total, top hotspot, first three
  recommended actions) from exact database numbers only — Gemini rephrases the computed
  statistics, or a clearly labelled offline rule-based briefing is shown instead.

### 4. Predictive Maintenance & Insights
- Per-area / per-category recurrence analysis over current + seeded historical issues
  (`/insights`): hotspot ranking with map, preventive recommendations.
- A transparent 30-day trend forecast with its assumptions stated on the page.
- PKR repair-cost estimate ranges, clearly labelled as estimates.
- A plain-language AI summary (Gemini) — or a clearly labelled offline fallback summary
  when no key is configured.
- **AI resolution verification:** when the field team resolves an issue with an after
  photo, Gemini compares it with the original evidence photo and records a verdict
  (resolved / partially resolved / not resolved / unclear) with confidence, evidence and
  limitations, shown with a before/after slider on the issue page. The verdict never
  blocks the workflow — the authority can confirm manually or reopen. If AI is
  unavailable it is labelled **"AI verification unavailable — authority to confirm
  manually"**; a verdict is never fabricated. (Added 16 Dec 2026; live verification of
  this new path is pending deployment — the underlying Gemini vision path was verified
  live on 12 Dec 2026.)

### 5. Trust & Decision Layer (differentiators)

- **🌧️ Monsoon / flood-risk mode** (dashboard toggle, Sahiwal-specific): deterministic
  re-ranking of the open queue with transparent added flood-risk points (drainage +18,
  garbage blocking drains +8, pothole near an open drainage fault +10, other pothole +5,
  streetlight +3, parking/other +2, severity ≥4 +4, safety ≥4 +3; capped +25). Original
  scores stay visible beside monsoon scores with per-issue reasons; toggling off restores
  the exact original order. No database writes. `/insights` adds a **Monsoon readiness**
  panel: ranked drainage hotspots + a rule-based pre-monsoon preventive checklist from
  exact counts (labelled planning aid, not a weather forecast).
- **⏳ "What if we delay?" explainer** (issue page, authority): deterministic 7/14/30-day
  simulation — projected priority (same formula), SLA breach date, report growth and
  PKR cost escalation — with every assumption listed. Gemini only rephrases the computed
  JSON into English + Urdu; labelled offline fallback otherwise. Never certainty.
- **🤖 AI transparency panel** (`/transparency`, linked in header + footer): each of the
  four AI call types with inputs, strict output schema, guardrails and fallback; model
  fallback chain; live `AiLog` aggregates (calls, fallback rate, latency) for the
  authority role only.
- **Rate limiting:** generous per-IP limits on login (30/10 min), report submission
  (60/hour) and tracking lookup (240/min) blunt scripted abuse without blocking judges.
- **📅 Authority repair-time commitment (ETA):** on any open issue the authority commits
  "we will fix this by <date>" (quick choices Today/Tomorrow/2 days/3 days/1 week or a
  custom date, optional note, SLA-target guidance with a past-SLA warning). Citizens see
  a live countdown on the tracking page in English + Urdu (on track / due today /
  overdue in red / repaired on time or late vs the promise); queue and field cards carry
  ETA badges and the dashboard counts overdue commitments. Every set/update/clear is on
  the audit timeline; authority-only, own-report guard, no schema change.

## Pages

| Route | Who | Purpose |
|---|---|---|
| `/` | Everyone | City-health overview + map of open issues |
| `/report` | Citizen | Photo report (EN/Urdu), map pin, optional GPS |
| `/track` | Citizen / public | Tracking code → status timeline |
| `/login` | All roles | Sign in |
| `/dashboard` | Authority | Priority queue, filters, map + list, analytics |
| `/issues/[id]` | Authority / field | Photo, AI analysis, priority breakdown, timeline, assignment |
| `/field` | Field team | Assigned tasks, status updates, resolution photo |
| `/insights` | Authority / public | Hotspots, 30-day forecast, PKR estimates, AI summary, monsoon readiness |
| `/transparency` | Everyone (stats: authority) | How our AI decides — prompt engineering, guardrails, fallbacks, AI-call stats |

## Tech stack

- **Next.js 14.2 + TypeScript + Tailwind CSS 3.4**
- **Prisma 5.22** — SQLite locally, Postgres (Neon) on Vercel
- **Gemini multimodal** (`gemini-3.5-flash-lite` primary, `gemini-flash-latest` then `gemini-2.5-flash` fallback),
  called **server-side only** via the `GEMINI_API_KEY` environment variable;
  20 s timeout; every call logged in `AiLog`
- **Leaflet + OpenStreetMap** loaded via CDN (map tiles need internet; the issue list
  works without the map)
- **scrypt** password hashing + signed **HMAC session cookie**

## AI Tools & Prompt Engineering Architecture

Four Gemini call types, all server-side only, all demanding **strict JSON** validated
field-by-field, all logged in `AiLog`, all with honest labelled fallbacks:
(1) **fault detection** from the citizen photo (category/severity/safety/confidence/
evidence/limitations; citizen text framed as untrusted data); (2) **resolution
verification** comparing before/after photos (verdict + confidence + evidence; never
blocks the workflow); (3) **authority briefing + insights summary** rephrasing
database-computed statistics JSON into English + Urdu without inventing numbers;
(4) **delay explainer** rephrasing a deterministic delay simulation. Model fallback
chain `gemini-3.5-flash-lite → gemini-flash-latest → gemini-2.5-flash`, 20 s timeout,
temperature 0.2. Exact prompts: [`AI_USAGE.md`](./AI_USAGE.md); live design panel:
`/transparency`. Numbers that decide priority, monsoon ranking, forecasts and delay
projections are computed in deterministic, unit-tested code — the model never invents
them.

## How this maps to the evaluation rubric

| Criterion | Evidence in this project |
|---|---|
| Functional Completeness & Engineering (25) | End-to-end citizen→AI→authority→field→verified-repair→tracking workflow; RBAC; duplicate merging; audit timeline; 91 automated tests (`npm test`) |
| AI Engineering / Prompt Engineering & Innovation (25) | Four structured-output Gemini call types with injection framing, schema validation, confidence thresholds, model fallback chain; AI resolution verification; grounded EN/Urdu briefing + delay explainer; `/transparency` panel; exact prompt log in `AI_USAGE.md` |
| UI/UX + Data + Product (20) | EN/Urdu citizen screens, mobile bottom nav, heatmap, SLA badges, before/after slider, monsoon badges with reasons, empty/error/loading states, accessibility labels |
| Problem Relevance / Practical Impact (15) | Sahiwal areas/departments, PKR estimates, monsoon/flood-risk mode + readiness checklist, no-hardware phone-first reporting, sample data labelled |
| Deployment / Security / Responsible AI (15) | Live on Vercel + Neon; secrets only in env vars; server-side RBAC; own-report guard; rate limiting; honest fallbacks; human-in-the-loop everywhere |

## Demo accounts

All demo accounts use the password **`demo1234`**. These are seeded sample accounts for
evaluation only — not real users.

| Email | Role |
|---|---|
| `citizen@citypulse.demo` | Citizen |
| `citizen2@citypulse.demo` | Citizen |
| `authority@citypulse.demo` | Authority |
| `field@citypulse.demo` | Field team |
| `field2@citypulse.demo` | Field team |

## Run locally (Windows PowerShell)

Prerequisite: Node.js 18+ installed.

```powershell
# 1. Get the code (clone the repo, or copy/unzip the project folder), then enter it
git clone <your-github-repo-url> citypulse-app
cd citypulse-app

# 2. Install dependencies
npm install

# 3. Create your local environment file from the template
copy .env.example .env
#    Then open .env and set SESSION_SECRET to any long random string.
#    GEMINI_API_KEY is optional locally: without it, reports are saved with
#    "AI analysis unavailable — manual categorisation" instead of AI analysis.

# 4. Create the local SQLite database from the Prisma schema
npx prisma db push

# 5. Seed demo data (Sahiwal areas, departments, demo users, sample issues)
npm run seed

# 6. Start the dev server
npm run dev
```

Then open <http://localhost:3000> in your browser and sign in with a demo account above.

To run the automated checks (if present in your copy):

```powershell
npm test
```

## Deploy to Vercel (live link)

Production setup: **GitHub repo `SyedSheheryar/citypulse-ai` (public) → Vercel →
Neon Postgres**, with Gemini called server-side only. Local development keeps using
SQLite (`prisma/schema.prisma`); production uses `prisma/schema.production.prisma`
(identical models, `provider = "postgresql"`). `vercel.json` makes the Vercel build
run `prisma generate` with the production schema before `next build`, and no page or
API route needs a live database connection at build time (all API routes are
`force-dynamic`; pages fetch data client-side).

Exact sequence:

1. **GitHub:** create the public repository **`SyedSheheryar/citypulse-ai`** and push
   this project to it. The push set must contain no `.env`, no `.env.production`, no
   `*.db`, no `node_modules` and no `.next` — `.gitignore` already excludes all of
   these (only `.env.example` / `.env.production.example` templates are committed).

2. **Neon:** create a free Postgres database at [neon.tech](https://neon.tech)
   (project name e.g. `citypulse-ai`) and copy its connection string
   (`postgresql://...?sslmode=require`). Keep it private — it is a password.

3. **Vercel:** **Add New → Project**, import `SyedSheheryar/citypulse-ai`
   (framework preset: Next.js; the build command comes from `vercel.json`).
   Before the first deploy, open **Settings → Environment Variables** and add these
   three for the Production environment — type/paste the values directly in Vercel,
   never send them in chat and never commit them:

   | Name | Value |
   |---|---|
   | `DATABASE_URL` | the Neon connection string from step 2 |
   | `GEMINI_API_KEY` | your Gemini API key (server-side only) |
   | `SESSION_SECRET` | any long random string (e.g. 40+ characters) |

4. **Create tables + seed Neon (run once, from your laptop).** In the project folder
   (Windows cmd or PowerShell):

   ```bat
   copy .env.production.example .env.production
   ```

   Open `.env.production` in Notepad and replace the placeholder with the real Neon
   connection string from step 2. `.env.production` is gitignored — it must never be
   committed or shared. Then run:

   ```bat
   npm run db:push:prod
   npm run seed:prod
   ```

   `db:push:prod` creates the tables in Neon using the production schema.
   `seed:prod` loads the demo users/areas/departments/sample issues.
   **Warning:** seeding **resets** the database (all existing app data is deleted and
   replaced with demo data), so run it once after first setup — not after real
   citizen reports exist. Both commands refuse to run unless `.env.production`
   contains a Postgres URL, so they cannot touch your local SQLite database.
   Afterwards, re-run `npx prisma generate` once if you go back to local SQLite
   development, so the generated client matches the local schema again.

5. **Deploy:** in Vercel, deploy the project (or **Deployments → ⋯ → Redeploy** if it
   already deployed before the env vars/seed were ready).

6. **Verify live:** open the Vercel URL, sign in as `authority@citypulse.demo` /
   `demo1234` and check the dashboard shows the seeded queue. Then sign in as
   `citizen@citypulse.demo`, submit a report with a real pothole photo, and confirm
   the issue shows AI category/severity/confidence (not the "AI analysis
   unavailable" label) — that proves the live Gemini key works. Finally check
   `/track` with the new tracking code and `/insights`.

> Local development is unchanged: SQLite via `.env` + `prisma/schema.prisma`,
> `npx prisma db push`, `npm run seed`, `npm run dev`, `npm test`.

## Evaluator walkthrough

1. Open the live link. The home page (`/`) shows the city-health overview and a map of
   open issues (seeded sample data, labelled as such).
2. Sign in as `citizen@citypulse.demo` / `demo1234`, go to **Report** (`/report`),
   upload a pothole photo, pick category **Pothole / road damage**, choose an area,
   drop the map pin (or use browser GPS), add a short description, and submit.
3. Note the tracking code shown (e.g. `CP-7K2QX`). If a Gemini key is configured, the
   issue now carries AI category, severity, safety risk, confidence, evidence and a
   recommended department; if not, it is honestly labelled
   "AI analysis unavailable — manual categorisation".
4. Open the issue (`/issues/[id]`) and check the **priority score breakdown**
   (severity / safety / location / reports / age) and its band.
5. Sign out and sign in as `authority@citypulse.demo`. On `/dashboard`, find the new
   issue in the priority queue; try the area/category/status/priority filters.
6. Open the issue, **verify** it, then **assign** it to *Roads & Infrastructure* and a
   field team member.
7. Sign out and sign in as the assigned field user (`field@citypulse.demo`). On
   `/field`, open the task, mark it **in progress**, then **resolved** with a resolution
   photo.
8. Sign out. Go to `/track`, enter the tracking code from step 3, and confirm the full
   timeline: reported → verified → assigned → in progress → resolved.
9. Visit `/insights`: hotspot ranking + map, the 30-day forecast with assumptions,
   PKR cost-estimate ranges, preventive recommendations, the **Monsoon readiness**
   checklist and the AI (or labelled offline-fallback) summary.
10. On `/dashboard`, toggle **🌧️ Monsoon mode** and watch drainage/water faults rise
    with transparent added points; toggle off to restore the exact original order.
    Open a Critical issue and read **⏳ What if we delay?** (7/14/30-day projection),
    then generate the English + Urdu explanation.
11. Visit `/transparency` ("How our AI decides") for the four AI call types, guardrails
    and fallbacks; as authority it also shows live AI-call statistics.
12. Optional checks: report the same fault again near the same pin to see duplicate
    merging raise the report count; try opening `/dashboard` as a citizen to see the
    server-side 403.

## Categories and departments

Categories: `pothole` (Pothole / road damage), `garbage` (Garbage overflow),
`streetlight` (Broken streetlight), `drainage` (Drainage / water leak),
`parking` (Illegal parking), `other` (Other civic fault).

Departments: Roads & Infrastructure · Sanitation & Waste · Street Lighting ·
Water & Sewerage · Traffic & Parking · Parks & Public Spaces.

## Honest limitations

- **Seed data is sample/simulated.** The ~28 seeded issues (including historical
  resolved ones), Sahiwal areas with importance weights, and placeholder SVG graphics
  are illustrative sample data, labelled as such in the app — they are not real
  municipal records and the placeholder graphics are not real photos.
- **AI needs a key.** Live Gemini vision/summary only run when `GEMINI_API_KEY` is set
  on the server. Without it (or on timeout/invalid response) the app degrades honestly:
  manual categorisation label, offline fallback summary — never fabricated AI output.
  AI severity/confidence are model judgements from a single photo and can be wrong;
  the authority verification step exists for that reason.
- **Estimates are estimates.** PKR repair-cost ranges and the 30-day forecast are
  transparent heuristics over current + seeded data, with assumptions shown; they are
  planning aids, not quotations or guarantees.
- **Map tiles need internet** (OpenStreetMap via CDN). Without internet the map area is
  blank but lists, forms and workflows still work.
- Demo accounts share one published password (`demo1234`) for evaluation convenience;
  a production deployment would need real account provisioning and password policies.
- **Monsoon points and delay projections are transparent heuristics**, not weather
  forecasts or guarantees; assumptions are shown wherever the numbers appear.
- **Rate limiting is in-memory per server instance** — a first line of defence against
  scripted abuse, not a distributed limiter.

## Further documentation

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — system diagram, data model, priority
  formula, duplicate rule, AI pipeline, security notes.
- [`AI_USAGE.md`](./AI_USAGE.md) — AI disclosure, exact prompt log, guardrails,
  fallback labelling.
- [`DEMO_SCRIPT.md`](./DEMO_SCRIPT.md) — timed 3-minute demo script.

## Production deployment

Live deployment runs on Vercel with a Neon Postgres database. Required
environment variables (set in Vercel, never committed): `DATABASE_URL`,
`GEMINI_API_KEY`, `SESSION_SECRET`. One-time database setup from a local
checkout: copy `.env.production.example` to `.env.production`, fill in
`DATABASE_URL`, then run `npm run db:push:prod` and `npm run seed:prod` once.
