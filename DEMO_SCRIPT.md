# CITYPULSE AI — 3-Minute Demo Script

DATUM Society GenAI Mastermind, CUI Sahiwal — Problem Set 01.
Scenario: **pothole photo upload → AI detection/severity/confidence → map pin →
priority ranking vs other issues → authority verify + assign → field team resolve with
photo → citizen tracking timeline → insights hotspot → closing impact/scalability.**

## Before recording (setup checklist)

- Open the **live deployed URL** (not localhost) in a clean browser window, zoom 100%.
- Have a clear **pothole photo** ready on the desktop (e.g. `pothole.jpg`) and a second
  photo of a repaired/clear road for the resolution step (e.g. `repaired.jpg`).
- Know the demo logins (password `demo1234` for all):
  `citizen@citypulse.demo`, `authority@citypulse.demo`, `field@citypulse.demo`.
- Start **signed out** on the home page. Close other tabs; silence notifications.
- Record at 1080p if possible; speak slightly slower than feels natural.
- **Fallback line if live AI is slow** (use it, don't wait in silence):
  > "While Gemini analyses the photo server-side — and note, if the AI were ever
  > unavailable, the report still saves and is honestly labelled 'AI analysis
  > unavailable — manual categorisation'; we never fabricate AI output."

## Script

### 0:00–0:20 — Problem + home overview

**Clicks:** Land on `/` (home). Slowly scroll/point to the city-health overview and map.

**Say:**
> "This is CITYPULSE AI, built for Problem Set 01 — smart city infrastructure
> management, with no hardware at all. Cities don't lack complaints; they lack a
> prioritised, trackable queue. Here is Sahiwal's live overview: open issues by
> category and area, on the map. The seeded issues you see are labelled sample data.
> Let me show you one real report, end to end."

### 0:20–0:55 — Citizen reports a pothole (photo + pin)

**Clicks:** **Login** → `citizen@citypulse.demo` / `demo1234` → **Report** (`/report`).
Upload `pothole.jpg`. Category: **Pothole / road damage** (point out the Urdu label).
Pick an area. Click the **map** to drop the pin (mention optional GPS button).
Type a short description, e.g. "Deep pothole near the main road, bikes swerving."
Click **Submit**.

**Say:**
> "As a citizen, I report a fault in under a minute: photo — validated and compressed
> automatically — category in English and Urdu, area, and a map pin; browser GPS is
> optional. No sensors, no cameras to install — the citizen's phone is the sensor."

### 0:55–1:25 — AI analysis + priority score

**Clicks:** On the submitted issue (`/issues/[id]`), point in order to: AI category,
severity, safety risk, **confidence**, evidence, recommended department, limitations.
Then point to the **priority score and its breakdown**, and the tracking code.
(If AI is still loading, use the fallback line above.)

**Say:**
> "Gemini vision analysed the photo on the server — the API key never reaches the
> browser. It detected a pothole, rated severity and safety risk, and it shows its
> confidence, the visible evidence, the recommended department — Roads and
> Infrastructure — and honestly, its limitations. That feeds a transparent priority
> score out of 100: severity 35, safety 25, location 15, report count 15, age 10.
> No black box — every point is explained. I also get a tracking code."

### 1:25–1:50 — Authority dashboard: ranking, verify, assign

**Clicks:** Sign out → login `authority@citypulse.demo` / `demo1234` → **Dashboard**
(`/dashboard`). Point to the queue order and the new pothole's rank/band; quickly apply
one filter (e.g. category = Pothole, or priority = Critical/High). Open the issue →
**Verify** → assign department **Roads & Infrastructure** + field team → save.

**Say:**
> "Now the authority. Issues are ranked by that score, so the most dangerous fault is
> first — not the loudest complaint. I can filter by area, category, status or
> priority, on the map or the list. I verify the report — a human always confirms the
> AI — and assign it to Roads and Infrastructure and a field team. Note: nobody can
> verify or resolve their own report; that's enforced on the server."

### 1:50–2:15 — Field team resolves with photo

**Clicks:** Sign out → login `field@citypulse.demo` / `demo1234` → **Field** (`/field`).
Open the assigned task → mark **In progress** → upload `repaired.jpg` → **Mark resolved
+ AI verify**. Wait for the verdict badge, then drag the **before/after slider**.

**Say:**
> "The field team sees only its assigned tasks. They resolve with a photo — and AI
> compares it with the original evidence photo and gives a verdict: resolved, partially,
> not resolved, or unclear, with confidence and evidence. Drag the slider: before,
> after. If AI is ever unavailable, it says so and the authority confirms manually —
> the verdict never blocks the repair, and nothing is fabricated."

### 2:15–2:35 — Citizen tracking timeline

**Clicks:** Sign out → **Track** (`/track`) → enter the tracking code from 0:55–1:25 →
show the timeline top to bottom.

**Say:**
> "And the citizen? With just the tracking code — no login needed — they see the full
> timeline: reported, verified, assigned, in progress, resolved, each step timestamped
> in an audit trail. That transparency is what makes people report the next fault."

### 2:35–2:55 — Insights: hotspot + forecast

**Clicks:** **Dashboard** → **Generate today's briefing** (show English + Urdu, note the
generated-at time and data basis; toggle the map **Heatmap** on briefly, point to an
**Overdue** SLA badge). Then **Insights** (`/insights`): top hotspot, 30-day forecast
with assumptions, PKR cost-estimate range, AI summary.

**Say:**
> "Each morning the authority gets a briefing in English and Urdu — open and Critical
> counts, what's overdue against its SLA, the top hotspot, and the first three actions —
> every number from the database, never invented. And prediction: recurring hotspots by
> area and category, a transparent 30-day forecast with stated assumptions, and PKR
> repair-cost estimates labelled as estimates. Fix the line, not just the leak."

### 2:55–3:00 — Closing impact / scalability

**Clicks:** Return to `/` home overview. Hold for the final line.

**Say:**
> "CITYPULSE AI: citizens report, AI prioritises, authorities act, everyone can verify.
> It runs on a phone photo and a map pin, so it scales from one Sahiwal street to any
> city in Pakistan. Thank you."

## Timing safety valves

- **AI slow (>5 s):** use the fallback line in the setup checklist, keep talking about
  the priority formula, and cut to the result when it appears. Do not re-submit.
- **Running long at 1:50:** skip the dashboard filter click; go straight to verify/assign.
- **Running long at 2:35:** show only the top hotspot + one line of the AI summary.
- **Map tiles slow:** point at the list instead and say "the list works even if map
  tiles can't load" — that's a designed behaviour, not a failure.
- Never claim seeded sample issues are real city data, and never read out any API key
  or secret on screen.
