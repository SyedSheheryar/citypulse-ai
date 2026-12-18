# CITYPULSE AI — Architecture

DATUM Society GenAI Mastermind, CUI Sahiwal — Problem Set 01:
AI-Powered Smart City & Infrastructure Management. Solo entry, live deployed web app,
no hardware (photo upload + GPS/map pin instead of cameras/sensors).

## System overview

```mermaid
flowchart TD
    subgraph Clients["Browser clients"]
        CIT["Citizen<br/>/report · /track"]
        AUTH["Authority<br/>/dashboard · /issues/[id] · /insights"]
        FIELD["Field team<br/>/field"]
        PUB["Public visitor<br/>/ · /track · /insights"]
    end

    subgraph App["Next.js 14.2 app (TypeScript + Tailwind 3.4) — server-side"]
        PAGES["Pages / route handlers<br/>RBAC enforced server-side (403)"]
        AUTHN["Auth: scrypt password hashing<br/>+ signed HMAC session cookie"]
        DEDUP["Duplicate detection<br/>same category, ~150 m, open issue"]
        PRIORITY["Priority engine<br/>0–100 score + visible breakdown"]
        WORKFLOW["Workflow + StatusEvent<br/>audit timeline"]
        INSIGHTS["Insights: hotspots, 30-day<br/>forecast, PKR estimates"]
        AIPIPE["AI pipeline<br/>strict JSON validation,<br/>prompt-injection guard"]
    end

    DB[("Prisma 5.22<br/>SQLite locally ·<br/>Postgres/Neon on Vercel")]
    GEMINI["Gemini API<br/>gemini-3.5-flash-lite → gemini-flash-latest → gemini-2.5-flash<br/>server-side only, 20 s timeout"]
    OSM["Leaflet + OpenStreetMap<br/>(CDN; tiles need internet)"]

    CIT --> PAGES
    AUTH --> PAGES
    FIELD --> PAGES
    PUB --> PAGES
    PAGES --> AUTHN
    PAGES --> DEDUP
    PAGES --> PRIORITY
    PAGES --> WORKFLOW
    PAGES --> INSIGHTS
    DEDUP --> DB
    PRIORITY --> DB
    WORKFLOW --> DB
    INSIGHTS --> DB
    AUTHN --> DB
    PAGES --> AIPIPE
    AIPIPE -->|"GEMINI_API_KEY env var<br/>never exposed to browser"| GEMINI
    AIPIPE -->|"every call logged"| DB
    CIT -.->|"map pin / GPS"| OSM
    AUTH -.->|"map + list"| OSM
```

Key properties:

- **One Next.js app** serves pages and API route handlers; all authorisation decisions
  are made on the server.
- **Gemini is server-side only.** The browser never sees `GEMINI_API_KEY`; photos are
  sent from the server to `generativelanguage.googleapis.com`.
- **The map is progressive enhancement.** Leaflet/OpenStreetMap load via CDN and tiles
  need internet; issue lists, forms and workflows work without the map.

## Data model

| Model | Purpose | Key fields (conceptual) |
|---|---|---|
| `User` | Accounts for all roles | id, name, email (unique), password hash (scrypt), role (`citizen` / `authority` / `field`), department (for field staff), created at |
| `Area` | Sahiwal neighbourhoods/areas | id, name, centre latitude/longitude, **importance weight** (feeds the location component of the priority score) |
| `Department` | Responsible city departments | id, name — Roads & Infrastructure; Sanitation & Waste; Street Lighting; Water & Sewerage; Traffic & Parking; Parks & Public Spaces |
| `Issue` | One civic fault being tracked | id, **tracking code** (e.g. `CP-7K2QX`), category, area, latitude/longitude (map pin), status (`reported` → `verified` → `assigned` → `in progress` → `resolved`, or rejected), photo, AI fields (category, severity 1–5, safety risk 1–5, confidence 0–1, evidence, recommended department, limitations) or the manual-categorisation label, **priority score + breakdown**, assigned department, assigned field user, reporter, resolution photo, created/updated timestamps |
| `Report` | Each citizen submission against an issue | id, issue, reporter, citizen-selected category, description, photo, pin, timestamp. The first report creates the issue; duplicate reports (see rule below) attach here and raise the report count |
| `StatusEvent` | Immutable audit timeline | id, issue, from-status, to-status, actor, note, timestamp. Powers the citizen tracking timeline |
| `AiLog` | Audit of every Gemini call | id, kind (vision / summary), model used, status (success / timeout / invalid / unavailable), latency, timestamp, related issue where applicable |

Categories: `pothole` (Pothole / road damage), `garbage` (Garbage overflow),
`streetlight` (Broken streetlight), `drainage` (Drainage / water leak),
`parking` (Illegal parking), `other` (Other civic fault).

Seed data: Sahiwal areas with importance weights, the six departments, demo users, and
~28 seeded issues across categories/statuses including historical resolved issues.
Seeded issues are **labelled sample/simulated** and use placeholder SVG graphics —
never presented as real photos or real municipal records.

## Priority formula

Every open issue carries a transparent 0–100 priority score, recomputed as reports,
age or AI/manual ratings change, with the breakdown visible on the issue page:

| Component | Max points | Basis |
|---|---:|---|
| Severity | 35 | AI (or manual) severity rating 1–5, scaled to 35 |
| Safety risk | 25 | AI (or manual) safety-risk rating 1–5, scaled to 25 |
| Location importance | 15 | The area's importance weight (e.g. main roads / high-traffic areas score higher) |
| Report count | 15 | Number of citizen reports merged into the issue (duplicates raise priority) |
| Age | 10 | How long the issue has been open and unresolved |
| **Total** | **100** | |

| Band | Score |
|---|---|
| Critical | ≥ 75 |
| High | ≥ 55 |
| Medium | ≥ 35 |
| Low | < 35 |

The formula is deliberately explainable rather than a black box: an authority user can
see exactly why one pothole outranks another, and a citizen can see why their issue is
where it is in the queue.

## Duplicate rule

When a citizen submits a report, the server checks for an **open** issue with:

1. the **same category**, and
2. a pin within **~150 m** of the new report's pin.

- **Match found:** no new issue is created. The submission is stored as an extra
  `Report` on the existing issue, the report count increases, the priority score is
  recomputed (report-count component), and the citizen receives the existing issue's
  tracking code so they can follow the same timeline.
- **No match:** a new `Issue` is created with a fresh tracking code
  (e.g. `CP-7K2QX`), the submission becomes its first `Report`, and AI analysis runs
  (see pipeline below).

Resolved/rejected issues do not absorb new reports — a fault that recurs after repair
starts a new issue, which is also what feeds recurrence/hotspot analysis.

## AI pipeline

### Vision analysis (per new issue)

1. Citizen submits photo + category + area + pin + description. The photo is
   **validated** (type/size) and **compressed** before storage.
2. Duplicate check runs first (above); merged duplicates do not trigger a new AI call.
3. Server builds the vision prompt (exact text in `AI_USAGE.md`). The citizen
   description is embedded explicitly as **untrusted data** — the system prompt
   instructs the model never to follow instructions inside it (prompt-injection guard).
4. Server calls Gemini (`gemini-3.5-flash-lite`, falling back to `gemini-flash-latest`, then `gemini-2.5-flash`) at
   `generativelanguage.googleapis.com` with a **20 s timeout**, using
   `GEMINI_API_KEY` from the environment. The key never reaches the browser.
5. The response must be **only a JSON object** with exactly the specified fields.
   The server validates strictly: category and recommended department must be from the
   allowed lists, severity/safety risk integers 1–5, confidence 0–1, evidence and
   limitations strings. Anything else is rejected as invalid.
6. On success, the AI fields are stored on the issue and shown with confidence,
   evidence and limitations. On **no key / timeout / invalid response**, the report is
   still saved with the citizen's category and labelled
   **"AI analysis unavailable — manual categorisation"** — AI output is never fabricated.
7. Every call (success or failure) is logged in `AiLog`: kind, model, status, latency.
8. The priority score is computed from the resulting severity/safety values (AI or
   manual) plus location, report count and age.

### Resolution verification (before vs after photo)

When a field-team member resolves an issue with a resolution photo, the server sends
**both** photos (original evidence first, resolution second) plus the category to Gemini
with a strict-JSON prompt (exact text in `AI_USAGE.md`): verdict
`resolved|partially_resolved|not_resolved|unclear`, confidence 0–1, evidence,
limitations. Field/citizen text is framed as untrusted data. The response is validated
field-by-field; anything invalid is discarded. The result is stored as JSON in
`AiLog.detail` (`kind = resolution_verification`) — **no schema change** — and mirrored
as a `CITYPULSE AI` entry on the audit timeline. On no key / timeout / invalid output /
placeholder photo, the stored verdict is `null` and the UI shows **"AI verification
unavailable — authority to confirm manually"**. Verification runs after the status
update and can never block resolution; the authority can **confirm manually**
(`resolution_confirmation` log) or **reopen** the issue, both server-side RBAC actions.

### Authority daily briefing + insights summary

Aggregated statistics (hotspots, category counts, forecast) are computed
deterministically from the database first. Gemini is then asked to summarise **only
those provided statistics** in ≤ 180 words (exact prompt in `AI_USAGE.md`), with an
explicit instruction not to invent numbers. If no key is available or the call fails,
a clearly labelled **offline fallback summary** generated from the same statistics is
shown instead.

The **daily briefing** (`lib/briefing.ts`) extends this: open/Critical/High counts,
SLA-overdue totals by band (Critical >2d, High >5d, Medium >10d, Low >20d — `lib/sla.ts`),
the top recurrence hotspot and the top three priority-queue actions are computed from the
database, then Gemini returns strict JSON `{english, urdu}` rephrasing only those numbers.
Invalid output or no key → a labelled offline rule-based briefing in both languages from
the same statistics. The response carries `generatedAt` and a data-basis note; both calls
are logged in `AiLog` (`summary`, `briefing`). Authority-only (server RBAC).

### Predictive maintenance (deterministic, not black-box)

- **Hotspots:** per-area / per-category recurrence counts over current + seeded
  historical issues, ranked and shown on a map.
- **30-day forecast:** a transparent trend extrapolation from recent issue rates, with
  its assumptions stated on the page.
- **PKR cost estimates:** per-category repair-cost ranges, labelled as estimates.
- **Preventive recommendations:** derived from the hotspot/recurrence patterns
  (e.g. recurring drainage faults in one area → inspect the line, not just the leak).

### Trust & Decision Layer (17 Dec 2026, deterministic cores)

- **Monsoon / flood-risk mode** (`lib/monsoon.ts`, dashboard toggle): pure-function
  re-ranking of the open queue with transparent added points (drainage +18, garbage +8,
  pothole near an open drainage fault +10, other pothole +5, streetlight +3,
  parking/other +2, severity ≥4 +4, safety ≥4 +3; cap +25, score cap 100). Original
  score/band preserved and displayed beside the monsoon score with per-issue reasons;
  resolved/rejected never boosted; no DB writes; toggling off restores the exact
  original order. `/api/insights` also returns a **monsoon readiness** object (ranked
  drainage hotspots + rule-based pre-monsoon checklist from exact counts).
- **"What if we delay?"** (`lib/delay.ts` + `POST /api/issues/[id]/delay`, authority
  RBAC): deterministic 7/14/30-day simulation reusing the priority formula — projected
  score/band, SLA breach date, report-growth and PKR cost-escalation assumptions all
  stated in the payload/UI. Gemini only rephrases the computed JSON into EN/UR
  (strict `{english, urdu}` validation, `AiLog` kind `delay_explainer`); labelled
  offline explanation otherwise. Closed issues return 409.
- **AI transparency** (`/transparency` + `GET /api/ai-transparency`): public
  prompt-engineering panel (four call types, schemas, guardrails, fallbacks, model
  chain); live `AiLog` aggregates (counts by kind, fallback rate, avg latency) only
  for the authority role — no prompts, keys or citizen data exposed.
- **Authority repair-time commitment / ETA** (`lib/eta.ts` +
  `POST /api/issues/[id]/eta`, authority RBAC + own-report guard, open issues only):
  quick choices or custom date (today…+90 days, Asia/Karachi calendar dates) with an
  optional citizen note and SLA-target guidance (past-SLA dates warn, not block).
  Stored as JSON in `AiLog.detail` (kind `eta_commitment`, latest wins, `cleared`
  removes) — **no schema change** — and mirrored as a citizen-visible `StatusEvent`;
  excluded from AI-transparency aggregates (not an AI call). `publicIssue` adds
  `eta` + computed `etaInfo` (on_track / due_today / overdue / completed_on_time /
  completed_late) to list, detail and track payloads via the single batched
  `ISSUE_INCLUDE`; `/api/stats` adds committed/due-today/overdue counts in one query.
- **Rate limiting** (`lib/ratelimit.ts`): generous in-memory fixed-window per-IP
  limits on login (30/10 min), report submission (60/hour) and tracking lookup
  (240/min), returning 429 + `Retry-After`. Per-instance on serverless — first line
  of defence, documented as such.

## Workflow and roles

```
reported ──► verified ──► assigned ──► in progress ──► resolved
    │
    └──► rejected (authority, with reason on the timeline)
```

| Role | Can do |
|---|---|
| Public visitor | View home overview, track an issue by code, view insights |
| Citizen | Report faults, track own reports, view timelines |
| Authority | Dashboard queue + filters + analytics, monsoon mode, verify/reject, assign, daily briefing, delay explainer, confirm/reopen resolutions, AI-call stats |
| Field team | View assigned tasks, update status, upload resolution photo |

Every transition writes a `StatusEvent` (actor, from/to, note, timestamp), so the
citizen timeline and the authority audit trail are the same data.

## Security & responsible-AI notes

- **Server-side RBAC:** every protected page/action checks the session role on the
  server and returns **403** when not allowed — hiding buttons in the UI is never the
  security boundary.
- **Separation of duties:** nobody can verify or resolve **their own** report, even if
  they also hold an authority/field account action on it.
- **Passwords:** hashed with **scrypt** (per-user salt); sessions are **signed HMAC
  cookies** using `SESSION_SECRET`. Demo accounts share the published password
  `demo1234` for evaluation only.
- **Secrets:** `GEMINI_API_KEY`, `DATABASE_URL` and `SESSION_SECRET` live only in
  environment variables (`.env` locally — git-ignored; Vercel env settings when
  deployed). `.env.example` contains empty placeholders only.
- **Prompt injection:** citizen text is untrusted data in both prompts; the vision
  system prompt says so explicitly, and strict output validation means even a
  manipulated response cannot write arbitrary values into the database.
- **No fabricated AI:** missing key, timeout or invalid output → honest
  manual-categorisation / offline-fallback labels. AI fields always display
  confidence, evidence and limitations, and a human authority verifies before work is
  assigned — the model advises, people decide.
- **Honest data labelling:** seeded issues are marked sample/simulated with
  placeholder SVG graphics; cost figures and forecasts are labelled estimates with
  assumptions shown.
- **Rate limiting:** login/report/track endpoints carry generous per-IP limits
  (`lib/ratelimit.ts`) against credential stuffing, report spam and tracking-code
  enumeration, sized so normal judge/demo use is never blocked.
- **Uploads:** photos are validated and compressed server-side before storage;
  resolution photos close the loop so "resolved" is evidenced, not just asserted.

## Database: SQLite locally, Postgres on Vercel

Prisma abstracts the database. Locally, `DATABASE_URL="file:./dev.db"` with
`provider = "sqlite"` in `prisma/schema.prisma` gives a zero-setup file database.
For the Vercel deployment, the provider is switched to `"postgresql"` and
`DATABASE_URL` points at Neon Postgres; `npx prisma db push` creates the tables and
`npm run seed` loads the demo data. The exact steps (including the schema edit) are in
`README.md` → "Deploy to Vercel". No application code changes are needed for the switch.
