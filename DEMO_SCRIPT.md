# CITYPULSE AI — 3-Minute Demo Script

DATUM Society GenAI Mastermind, CUI Sahiwal — Problem Set 01.
Scenario: **pothole photo upload → AI detection/severity/confidence → map pin →
priority ranking → monsoon mode re-ranking → "what if we delay?" → authority verify +
assign → field team resolve with AI-verified photo → citizen tracking → monsoon
readiness + forecast → AI transparency → closing impact/scalability.**
Trust & Decision Layer moments are woven in below; to stay inside 3:00 we CUT the
dashboard filter click, the heatmap toggle, generating the daily briefing live
(mention it in one line instead), and reading the AI summary aloud.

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

### 1:25–1:50 — Authority: monsoon mode + "what if we delay?" + verify/assign

**Clicks:** Sign out → login `authority@citypulse.demo` / `demo1234` → **Dashboard**
(`/dashboard`). Point to the queue order, then click **🌧️ Turn on monsoon mode** and
point to a drainage card rising with its `Monsoon 50.5 → 68.5 (+18)` badge and reason
line. Toggle it back **off** (exact original order returns). Open the top Critical
issue → scroll to **⏳ What if we delay?** → point to the +30-day row (projected score,
SLA breach, cost growth) and the assumptions toggle. Back to your pothole → **Verify**
→ assign **Roads & Infrastructure** + field team → save → in **📅 Tell citizens when
this will be fixed** click **2 days** → **Commit repair time** (one click; citizens
then see the countdown on tracking).

**Say:**
> "Now the authority. Issues are ranked by that score, so the most dangerous fault is
> first — not the loudest complaint. And because this is Sahiwal: monsoon mode. One
> toggle re-ranks the queue for flood risk — drainage faults rise with transparent
> added points and a stated reason, original scores stay visible, and toggling off
> restores the exact order. On any issue I can ask: what if we delay? Seven, fourteen,
> thirty days — projected priority, SLA breach date, repair-cost growth, every
> assumption listed; AI explains it in English and Urdu, but the numbers are computed,
> never invented. I verify the report — a human always confirms the AI — assign it, and
> commit a repair date: fixed within two days. The citizen sees that promise counting
> down, in English and Urdu, and if we miss it, it turns red — accountability built in.
> Nobody can verify their own report; that's enforced on the server."

### 1:50–2:12 — Field team resolves with photo

**Clicks:** Sign out → login `field@citypulse.demo` / `demo1234` → **Field** (`/field`).
Open the assigned task → mark **In progress** → upload `repaired.jpg` → **Mark resolved
+ AI verify**. Wait for the verdict badge, then drag the **before/after slider**.

**Say:**
> "The field team sees only its assigned tasks. They resolve with a photo — and AI
> compares it with the original evidence photo and gives a verdict: resolved, partially,
> not resolved, or unclear, with confidence and evidence. Drag the slider: before,
> after. If AI is ever unavailable, it says so and the authority confirms manually —
> the verdict never blocks the repair, and nothing is fabricated."

### 2:12–2:30 — Citizen tracking timeline

**Clicks:** Sign out → **Track** (`/track`) → enter the tracking code from 0:55–1:25 →
show the timeline top to bottom.

**Say:**
> "And the citizen? With just the tracking code — no login needed — they see the full
> timeline: reported, verified, assigned, in progress, resolved, each step timestamped
> in an audit trail. That transparency is what makes people report the next fault."

### 2:30–2:52 — Insights: monsoon readiness + forecast, then AI transparency

**Clicks:** **Insights** (`/insights`): point to **🌧️ Monsoon readiness** (ranked
drainage hotspots + preventive checklist), then the top recurrence hotspot and 30-day
forecast. Mention the dashboard's English + Urdu daily briefing in one line (do not
generate it live — cut for time). Then **AI Transparency** (`/transparency`): flash the
four AI call types and the fallback labels; if still signed in as authority, point to
the live AI-call statistics.

**Say:**
> "Prediction, Sahiwal-style: monsoon readiness ranks the drainage hotspots and gives a
> pre-monsoon checklist from exact counts, beside a transparent 30-day forecast with
> stated assumptions and PKR estimates labelled as estimates. Each morning the authority
> also gets an English and Urdu briefing from the same database numbers. And because
> trustworthy AI matters: this public panel shows every AI call — its schema, guardrails,
> confidence thresholds and honest fallback. Nothing is a black box."

### 2:52–3:00 — Closing impact / scalability

**Clicks:** Return to `/` home overview. Hold for the final line.

**Say:**
> "CITYPULSE AI: citizens report, AI prioritises, authorities act, everyone can verify.
> It runs on a phone photo and a map pin, so it scales from one Sahiwal street to any
> city in Pakistan. Thank you."

## Timing safety valves

- **AI slow (>5 s):** use the fallback line in the setup checklist, keep talking about
  the priority formula, and cut to the result when it appears. Do not re-submit.
- **Running long at 1:50:** skip the delay-explainer scroll; keep the monsoon toggle
  (it is the unique Sahiwal moment) and go straight to verify/assign.
- **Running long at 2:30:** show only monsoon readiness + one forecast line, then flash
  `/transparency` for 3 seconds without reading it.
- **Map tiles slow:** point at the list instead and say "the list works even if map
  tiles can't load" — that's a designed behaviour, not a failure.
- Never claim seeded sample issues are real city data, and never read out any API key
  or secret on screen.
