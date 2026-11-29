# Growth Center: From 2,050 to 10,556 attendees

**RISA Labs Growth APM Assignment · Challenge A: Attendee Growth**

**Mohammad Cezanne Barvatiya · Roll no. ME23B0179 · IIT Madras**

| Deliverable | Link or file |
|---|---|
| **Live product** (dashboard, campaign and task manager, AI growth analyst) | **https://growth-center-two.vercel.app** (no login needed) |
| Strategy deck | `RISA_ME23B0179_MohammadCezanneBarvatiya.pdf`: title page, the 3 strategy slides, and appendix pages A and B |
| Source code | https://github.com/cezanne2204/growth-center |
| Dataset used | The provided Attendee Dataset (CampusFest 2025), unchanged, in `data.json` |

## Contents
1. Summary
2. Challenge and city choice
3. Research and data sources (facts vs assumptions)
4. The 2025 dataset: cleaning and what it tells us
5. Slide 1: target model and detailed calculations
6. Slide 2: the five bets, budget, timeline and prioritisation
7. Slide 3: signals, thresholds and how we adapt
8. The product: Growth Center
9. The AI growth analyst
10. Demo workflow (step by step)
11. Architecture, setup and deployment
12. Tools used, and what was reused, modified and verified
13. Testing
14. Known limitations
15. Appendix: notes A1–A15 behind the slides

---

## 1. Summary

With a **₹10L** budget (2025 spent ₹2.74L), 2025 conversion rates say we can bring **8,182 unique attendees**. That's the base case, 4.0× 2025's 2,050, at ₹122 each.

Converting interest we already win stretches that to **10,556** (5.1×, ₹95 each) for the same money. That means show-up reminders, group passes through colleges, a rewarded referral loop, ambassadors paid per attendee and a walk-in push.

The venue must hold **7,600 people at once** with **8 entry lanes**. The constraint is budget, not audience: about 1.58L Chennai students are likely to hear of the fest, 15–19× the target.

The plan is run from **Growth Center** (https://growth-center-two.vercel.app). It measures the funnel against targets, diagnoses which campaigns work, recommends where money should move, manages campaigns and tasks, and has an AI analyst that answers from the app's live data and turns insights into tasks after the user confirms.

---

## 2. Challenge and city choice

- **Challenge A (attendee growth).** The provided dataset covers the full attendee funnel, from reach to gate scans, so every rate in the model can be taken from real 2025 behaviour instead of guessed.
- **Chennai.** About 3.55L students in Chennai, Kancheepuram, Tiruvallur and Chengalpattu live within one commute of a central venue, and the city has a proven fest culture.
  - Four large universities hold 91.5k students, so one partnership can reach 8,000–54,000 students.
  - 113 engineering colleges give dense ground for campus ambassadors.
- **Format and budget.** 2 days, same as 2025. The budget is ₹10L, on the assumption that sponsorship grew on the back of 2025's numbers and the administration is contributing to make the fest bigger.

---

## 3. Research and data sources

| Fact | Value | Source | Type |
|---|---|---|---|
| Students in Chennai metro (4 districts) | 3.55L | Tamil Nadu Statistical Handbook 2022-23; AISHE | Sourced |
| Engineering colleges | 113, about 1,280 students each (1.45L) | AISHE | Sourced |
| Students in 4 large universities | 91.5k (IIT Madras counted as 8,000) | University websites; VIT Chennai | Sourced |
| Arts and science students | 1.18L | TN Statistical Handbook | Sourced |
| WhatsApp utility message price in India | ₹0.115 per message | Meta WhatsApp Business pricing | Sourced |
| Every 2025 rate: reach cost, lead rate, registration, confirmation, show-up, walk-ins, gate pattern | Sections 4–5 | Provided Attendee Dataset (CampusFest 2025) | Data |
| Awareness shares 60% / 45% / 32% | | Our coverage plan | **Assumption** |
| Reach-cost premium when buying 4× the 2025 volume | +15% | Our judgement | **Assumption** |
| Lever uplifts (group pass, referral, ambassador, show-up, walk-in) | Section 5.3 | Anchored to 2025's best channel | **Assumption** |
| Pacing bands (85% / 95% / 105%) and their actions | Section 7 | Team decision rule | **Assumption** |

---

## 4. The 2025 dataset: cleaning and what it tells us

### 4.1 Cleaning rules (applied identically in the analysis, the deck and the app)

| Rule | Effect |
|---|---|
| Remove duplicate rows by ID | 2 marketing, 4 registration-history and 20 check-in duplicates removed |
| Count only `person_type = external` | 40 internal, 10 staff and 10 test people excluded |
| Attendee = distinct external person with a check-in that is `admitted` **and** `verified` | Re-entries and failed scans are not double counted |
| Registration status = latest status on or before the date being viewed | No leakage from later dates |
| Targets = the target version in effect on that date | The launch plan until 15 Mar, then the revised plan |
| Spend is net of vendor credits | 4 negative rows (−₹6,500) kept |

### 4.2 2025 baseline after cleaning

3,625 identified people → 3,500 campaign leads → 2,800 registrations → 2,500 confirmed → 1,925 registrants attended, plus 125 walk-ins, for **2,050 unique visitors**. Spend was ₹2.74L, or **₹134 per attendee**. The revised targets were 3,600 identified, 3,200 registrations and 2,200 visitors, against a ₹3L budget.

| Campaign | Spend | Leads | Registrations | Confirmed | Attended | Show-up | ₹ per attendee | Decision |
|---|---|---|---|---|---|---|---|---|
| Student referrals | ₹19,000 | 410 | 350 | 320 | 275 | 78.6% | ₹69 | Scale |
| Organic search | ₹14,000 | 290 | 250 | 225 | 195 | 78.0% | ₹72 | Scale |
| College partnerships | ₹31,000 | 500 | 450 | 420 | 385 | 85.6% | ₹81 | Scale |
| Community groups | ₹16,000 | 250 | 200 | 185 | 165 | 82.5% | ₹97 | Scale |
| Campus ambassadors | ₹42,000 | 600 | 520 | 480 | 390 | 75.0% | ₹108 | Scale |
| Paid social | ₹93,000 | 960 | 680 | 580 | 340 | 50.0% | ₹274 | **Stop** |
| Creator partners | ₹59,000 | 490 | 350 | 290 | 175 | 50.0% | ₹337 | **Stop** |
| **Total** | **₹2,74,000** | **3,500** | **2,800** | **2,500** | **1,925** | **68.8%** | **₹134** | |

### 4.3 What we concluded

- **Interest was won and then lost.**
  - 875 of 2,800 registrants never came.
  - 275 people started the registration form but never finished.
  - 88 people were waitlisted, and only 1 was ever promoted.
- **Money went to the weakest channels.** Paid social and creators took 56% of spend but brought 25% of attendees. Paid social alone caused 117 of 229 opt-outs.
- **The best channel was underfunded.** College partnerships had the highest show-up (86%) at ₹81 per attendee, but got 11% of spend. Referrals were the cheapest at ₹69 and had the most leads per 1,000 reach (8.4).
- **Walk-ins are a timing opportunity.** All 125 walk-ins arrived in the 11am hour, and none were targeted. The 6pm spike on day 1 was 400 re-entries, not new people.
- **Two things we deliberately did not use:**
  - "Early registrants show up less" is a channel-mix artefact.
  - Emailed registrants showing up at the same rate as everyone else says nothing about email, because emails only went to people who had not registered.

---

## 5. Slide 1: target model and detailed calculations

### 5.1 Audience

| Segment | Students | Aware (assumed) | Aware students | Why this priority |
|---|---|---|---|---|
| P1: 4 large universities | 91.5k | 60% | 54.9k | One deal reaches 8k–54k students |
| P2: Engineering colleges | 1.45L | 45% | 65.1k | Ambassadors at the 35 largest colleges |
| P3: Arts and science | 1.18L | 32% | 37.9k | Many small colleges, so digital first |
| **Total** | **3.55L** | **45%** | **1,57,912** | |

### 5.2 Funnel: reach → registrations → attendees

| Stage | How it is calculated | 2025 | Base | Stretch |
|---|---|---|---|---|
| Reach | Each channel's spend ÷ its 2025 cost per 1,000 reach × 1.15 | 6.66L | 22.6L (₹443 per 1,000) | 23.0L (₹405 per 1,000) |
| Leads | 1 − Π (1 − channel lead rate)^(channel reach ÷ aware pool), about 14 exposures per aware student | 3,500 | 12,106 (7.7% of aware) | 12,785 (8.1%) |
| Registered | Each channel's 2025 lead → registration rate | 2,800 (80%) | 10,149 (84%) | 11,368 (89%) |
| Attended | Each channel's 2025 registration → attendance rate | 1,925 (68.8%) | 7,683 (76%) | 9,711 (85%) |
| Walk-ins | 2025 walk-in share (6.1%) on top | 125 | 499 | 844 (8%) |
| **Unique attendees** | | **2,050** | **8,182** | **10,556** |
| Cost per attendee | ₹ spend ÷ attendees | ₹134 | ₹122 | ₹95 |

The per-channel working is in appendix A3.

### 5.3 Base → stretch: +2,374 from named bets

| Change | Attendees |
|---|---|
| Move ₹1.3L out of paid social and creators | −181 |
| Bet 2: group passes (15% cheaper reach, +3 pts registration in partnerships) | +791 |
| Bet 3: referral loop (0.17 → 0.30 referred leads per registrant) | +446 |
| Bet 1: reminders (+6 pts show-up) | +633 |
| Bet 1: form completion (one third of 275 abandoned forms recovered) | +268 |
| Bet 4: ambassadors paid per attendee (75% → 88% show-up) | +159 |
| Paid and creators as retargeting only (50% → 60% show-up) | +43 |
| Bet 5: walk-in push (6% → 8% walk-in share) | +214 |
| **Total (rounded)** | **+2,373 ≈ +2,374** |

### 5.4 Acquisition economics

| Metric | 2025 | Base | Stretch |
|---|---|---|---|
| Marketing spend | ₹2.74L | ₹10L | ₹10L |
| Cost per 1,000 reach | ₹411 | ₹443 | ₹405 |
| Cost per registration | ₹98 | ₹99 | ₹88 |
| Cost per attendee | ₹134 | ₹122 | ₹95 |
| Growth vs 2025 | n/a | 4.0× | 5.1× |

### 5.5 Capacity, scaled from the 2025 gate data

2025 peaked at 1,470 people on site and 111 scans in the busiest 15 minutes. We scale those by attendees (10,556 ÷ 2,050 for the stretch):

| | Base | Stretch |
|---|---|---|
| Ground capacity needed (on site at the night show) | 5,900 | 7,600 |
| Entry lanes (300 scans per lane per hour) | 6 | 8 |
| Peak 15-minute scans | 443 | 572 |
| Registrations needed per week (12 weeks) | 846 | 947 |

### 5.6 Sensitivity (base attendees)

| Awareness ↓ · reach-cost premium → | +0% | +15% (plan) | +30% | +50% |
|---|---|---|---|---|
| 80% of plan | 9,249 | 8,102 | 7,208 | 6,283 |
| Plan (1.58L aware) | 9,354 | **8,182** | 7,271 | 6,331 |
| 120% of plan | 9,425 | 8,236 | 7,313 | 6,363 |

The cost input matters most. Each +15 points of premium moves the base by 900–1,200 attendees, while ±20% awareness moves it by about 1%. The cost input comes straight from 2025 spend data.

---

## 6. Slide 2: the five bets

| # | Bet | Concept and 2025 evidence | Extra attendees | Budget · team · timing | How we test it · KPIs | Risk → mitigation | Score |
|---|---|---|---|---|---|---|---|
| 1 | Turn registrants into attendees | Reminders a week before, two days before and on the day. Automatic waitlist promotion, pass transfer to a friend, and links to resume a half-filled form. Evidence: 875 no-shows, 1 of 88 waitlisted promoted, 275 abandoned forms. | +901 | ₹50k · 2 CRM volunteers · weeks 1–12 | 10% random holdout gets no reminders. KPIs: confirmation 2 days out, show-up vs holdout, form completion | Message fatigue → at most 3 sends, utility templates only | 96 |
| 2 | Group passes through college partnerships | A club or class representative registers 10 or more friends at once. Perks: a priority entry lane and a reserved night-show zone. Evidence: partnerships were the best channel (90% registered, 86% came) but got 11% of spend. | +791 | ₹3L · 3 partnership leads · sign weeks 1–2, run 3–10 | 5 pilot colleges vs 5 without group passes, 2 weeks. KPIs: registrations per college, group size, group show-up | Clubs sign but never activate → pay clubs on milestones | 87 |
| 3 | Rewarded referral loop | Every registrant gets a code, and the reward unlocks when 3 invited friends are verified at the gate. Evidence: cheapest channel (₹69 per attendee), most leads per 1,000 reach, only 0.17 referrals per registrant. | +446 | ₹1.2L · 1 product lead, 1 operations lead · weeks 3–12 | Split-test two rewards (front-zone access vs merchandise). KPIs: referrals per registrant (aim 0.3), show-up of referred friends | Low-intent sign-ups → reward only on verified attendance | 72 |
| 4 | Pay ambassadors per attendee | Pay ₹80 per verified attendee instead of per sign-up, with tiers and a top-10 bonus. Evidence: ambassadors brought the most leads (600), but only 75% of their registrants came. | +159 | ₹2L (same as base) · 60 ambassadors · weeks 1–12 | Half stay on the old payout for 3 weeks. KPIs: show-up of their registrants, cost per attendee | Later pay lowers motivation → pay part upfront | 55 |
| 5 | Late-morning walk-in push | Local Instagram story ads and flyers at nearby colleges and hostels on event mornings, plus a registration desk at the gate. Evidence: all 125 walk-ins arrived around 11am, and none were targeted. | +214 | ₹20k · volunteers · both event days | Promote in some nearby areas, not others. KPIs: walk-ins per hour, queue time at the desk | Gate queues → open a manual desk after 15 minutes | 52 |

**Prioritisation framework:** a weighted score out of 100 = 35% impact + 25% evidence + 20% cost + 10% ease + 10% scale, each rated 1–5 (details in A9).

**Decisions:**
- **Double down** on bets 1 and 2: +1,692 attendees, 71% of the gain.
- **Validate** bets 3 and 4 before scaling them.
- **Pilot** bet 5.

**Deprioritise or reject:**
- **Paid social and creators shrink** from ₹3L to ₹1.7L and become retargeting only: 56% of 2025 spend for 25% of attendees, and paid social registration starts fell from 7 to 3 per 1,000 reached.
- **Email blasts are rejected:** emailed registrants showed up at 69%, the same as everyone, and opt-outs were already high.
- **Extra awareness spend is rejected:** +20% awareness adds only about 1% more attendees.

**Dependencies and overlap:**
- Referrals start in week 3, once there are registrants to invite friends.
- Each college has one owner (a partnership lead or an ambassador), so no attendee is counted twice.

**₹10L budget by line:**

| Line | Budget |
|---|---|
| Partnerships, including the group-pass pilot | ₹3L |
| Ambassadors | ₹2L |
| Referral loop | ₹1.2L |
| Paid retargeting | ₹1.2L |
| Community, organic and creators | ₹1.9L |
| Reminders and forms | ₹0.5L |
| Walk-in push | ₹0.2L |

---

## 7. Slide 3: signals, thresholds and how we adapt

| Bet | Critical variable · risk | Experiment → early signal | STOP | CHANGE | SCALE |
|---|---|---|---|---|---|
| 1 Show-up | Show-up gap vs holdout (model +6 points), form completion (2025: 91%) · message fatigue | 10% holdout, at most 3 sends → 7-day reply rate, weeks 2–4 | Gap <2 points or opt-outs >3% → keep only the day-before reminder | Gap 2–5 points → change timing and wording | Gap ≥5 points and opt-outs ≤3% → add SMS and calls for non-responders |
| 2 Group passes | Registrations per pilot college vs control, group show-up · clubs never activate | 5 pilot vs 5 control colleges → groups formed by week 4 | No better than control → plain partnerships, money to referrals | 1.0–1.3× → richer perks, or pay the club representative | ≥1.3× and group show-up ≥80% → roll out to about 40 colleges |
| 3 Referral | Referrals per registrant (2025: 0.17, model: 0.3) · low-intent sign-ups | Two rewards split-tested from week 3 → invites sent, weeks 3–5 | <0.17 → end paid rewards | 0.17–0.25 → switch to the winning reward | ≥0.25 by week 6 and referred show-up ≥75% → raise the reward cap |
| 4 Ambassadors | Show-up of their registrants (2025: 75%, model: 88%) · motivation drops | Half stay on the old payout for 3 weeks → confirmation rate, week 3 | <78% or sign-ups down ≥25% → return to the old payout | 78–82% → adjust tiers or pay part upfront | ≥82% and sign-ups down <15% → move everyone to the new payout |
| 5 Walk-ins | Walk-ins 10am–1pm on day 1 (stretch: about 840 over both days) · queues | Promote in some areas only → day-1 walk-ins by 1pm (plan about 400) | <200 → end ads, move volunteers to the gate | 200–400 → move ads to the areas that responded | ≥400 → double the day-2 push |
| Σ All bets | Projected attendees vs 8,182 · money spent before weak channels show | Forecast = confirmed × 77% + walk-ins → registrations vs plan (week 6: 4,039) | Below 85% of plan → drop the stretch, report against the base. Retargeting >₹200 per attendee or opt-outs >5% → stop it | 85–95% → move money from paid social and creators to partnerships and referrals | 95–105% → hold; >105% → bring stretch spend forward |

**How we adapt:**
- **Decision calendar:** week 3 read the pilots, week 6 scale or stop them, week 9 shift money to winners, week 12 run the show-up push.
- **Overrides:** stop overrides scale, and we scale only when every condition passes.
- **Show-up before the fest** is read through confirmations, using the 77% calibration in A12. Gate scans replace it on event days.

**The loop the product runs:**
1. **Signal:** the dashboard shows pacing, holdout gaps and ₹ per attendee.
2. **Diagnose:** the AI analyst separates evidence from hypothesis.
3. **Decide:** the pre-set scale, change or stop thresholds apply.
4. **Execute:** a task with an owner and due date is created, after the user confirms.
5. **Measure:** re-forecast and re-test every week.

---

## 8. The product: Growth Center

**Live:** https://growth-center-two.vercel.app

### 8.1 How it maps to the brief

| Brief asks for | Where it is in the product |
|---|---|
| **1. Measure performance:** funnel, campaign KPIs, targets vs actuals, conversion rates, budgets, projected outcomes | **Measure** page: a pacing status banner with the rule that applies, 4 KPI cards against targets with trend lines, a 7-step funnel with conversion rates and the biggest leak marked, a pacing chart against the target, weekly momentum, spend by campaign, registration status, and forecast visitors |
| **2. Diagnose performance:** winners, losers, bottlenecks, drivers of change | **Diagnose** page: a card per campaign with its scale / change / stop decision, the reason and the weakest funnel step. Also a cost-against-conversion quadrant, a last-7-days-vs-previous-7 table, drop-off and opt-out charts, gate entries by hour, the full metrics table, and a data-quality log |
| **3. Support decisions:** prioritise, allocate, scale / change / stop | **Decide** page: the pacing rule with today's row highlighted, recommended money moves (from where, to where), and the 2026 Chennai plan recomputed live. Shows without vs with the bets by channel, venue capacity, and sliders to test assumptions |
| **4. Manage execution:** campaigns, tasks, owners, deadlines; data changes update analytics | **Execute** page: editable 2026 campaigns (channel, owner, budget, weeks, status) and a task board (To do, In progress, Blocked, Done) with owners, due dates and overdue flags. **Data** page: edit, add or delete any 2025 record, and every page and the AI recompute. Every edit can be undone. All changes persist in the database. |
| **5. Embedded AI analyst and copilot** | Side panel on every page, see section 9 |

### 8.2 What data it runs on

- **Measure, Diagnose and the AI** run on the provided CampusFest 2025 dataset, treated as the live campaign.
  - The **timeline** at the top replays it: drag to any day, or press Replay, and every number is recomputed from only the records dated up to then.
  - This is how the team would watch the campaign mid-flight. It also lets reviewers test with the original data, and with changed data.
- **Decide and Execute** also run the 2026 Chennai plan. Its projection uses the same formulas as the deck, fed by the 2025 rates, so editing 2025 data changes the plan too.

### 8.3 How a data change flows through

Editing a value on the Data page saves an *edit record*; the original dataset is never overwritten. The engine re-applies all edits, re-cleans the data and recomputes every metric, flag, forecast and plan figure. The AI reads the same recomputed data, so its answers change too. Undo deletes the edit record.

---

## 9. The AI growth analyst

**Model:** Google Gemini, through a server function (`/api/chat`) that keeps the API key private. The app tries `gemini-3.5-flash` first, then falls back to `gemini-3.1-flash-lite` and `gemini-3-flash-preview` if a model is unavailable, at low thinking level for speed.

**How it uses real data (not generic knowledge):**
1. The browser sends the question, the conversation and the list of tools to Gemini.
2. Gemini asks for the data it needs, and the browser runs that tool on the app's current data, including any edits.
3. The result goes back to Gemini, which answers with the numbers and shows its calculation. This repeats up to 8 rounds.
4. Each answer shows **"Sources checked"** tags (for example, Dashboard summary or Campaign metrics) and the time taken, so it is visible that the answer came from the data.

**Tools (12):**

| Tool | Shown as | What it returns |
|---|---|---|
| get_briefing | Dashboard summary | Targets, actuals, rates with the correct bases, forecast, pacing, every campaign's metrics and decision, last 7 days |
| get_overview | Targets and funnel | Detailed funnel and status mix at any date |
| get_campaign_metrics | Campaign metrics | Full per-campaign metrics and flags |
| get_recent_changes | Last 7 days | Registrations and spend by campaign, last 7 vs previous 7 days |
| query_data | Raw records | Count, sum, average, minimum or maximum over any cleaned table, with filters and grouping |
| get_weekly_pacing | Weekly pacing | Cumulative registrations and spend by week |
| get_data_quality | Data quality | What was excluded and why |
| get_plan_2026 | 2026 plan | Campaigns, budgets, owners, projection, capacity |
| simulate_plan_change | What-if on 2026 plan | Projected visitors before and after a budget or status change, without saving |
| list_tasks | Task list | Tasks with owners, due dates and status |
| propose_task | Task drafted for approval | A Confirm card; the task is saved only when the user clicks Confirm |
| propose_budget_change | Budget change drafted for approval | A Confirm card for a 2026 campaign budget or status change |

**How the brief's requirements are met:**
- **Understands the data.** Every number comes from a tool, and its instructions forbid inventing data.
- **Analyses and diagnoses.** It compares campaigns, finds the weakest step and explains week-on-week changes. Answers are laid out as **Evidence**, **Assumption** and **What to do**.
- **Recommends actions.** It uses the same scale / change / stop and pacing rules as the deck, and can test a shift with the what-if tool.
- **Connects to execution.** Proposals appear as Confirm cards. Nothing is written until the user clicks Confirm, and confirmed tasks appear on the Execute board, marked "AI, confirmed".
- **Handles uncertainty.** Its instructions list what the data cannot answer: colleges, demographics, revenue, unique reach, reasons for not attending, and causal impact without a control group. It says so first and names the data needed.
- **Avoids a known trap.** Its instructions define both show-up bases (68.8% of registrants vs 77% of confirmed), so it never compares them with each other.

---

## 10. Demo workflow (step by step)

Open https://growth-center-two.vercel.app. The AI writes each answer live, so the wording will vary, but the numbers come from the same data every time.

1. **Measure.** At 20 Apr 2025 the banner shows **At risk**: registrations finished at 88% of the 3,200 goal. Drag the timeline to early March to see it **Off track** at 78%, with every number recomputed.
2. **Diagnose.** Paid social and creator partners are marked **Stop** (cost 2× the average). The other five campaigns are marked **Scale**.
3. **Ask the AI** using chip 1, "Why did we miss the goal?". It checks the dashboard summary and answers that 2,050 is 150 short of 2,200, with evidence (registration shortfall, 50% show-up on paid social and creators) separated from assumptions.
4. **Follow up** with chip 2, "Where should money go?". It builds on the previous answer and recommends moving money from paid social and creators to partnerships and referrals, citing ₹ per attendee. It may run a what-if on the 2026 plan.
5. **Turn it into a task** with chip 3. A **Confirm** card appears. Click Confirm, and the task appears in **Execute → To do**, marked "AI, confirmed". Reload the page: it is still there.
6. **Ask something the data can't answer** with chip 4, "What share of attendees came from each college?". It says the dataset has no college field and names the data that would be needed.
7. **Change the data:**
   - Go to **Data → Daily Marketing**, search `C02`, and increase one row's spend.
   - Measure and Diagnose update straight away.
   - Ask the AI "What is paid social's cost per attendee now?". It answers with the new figure.
   - Click **Undo** to restore the original data.

---

## 11. Architecture, setup and deployment

```
Browser: index.html + app.js (pages, charts, AI loop) + engine.js (cleaning and metrics) + data.json (2025 dataset)
  ├── /api/config  → tells the page the Supabase settings and whether AI is on
  ├── /api/chat    → Vercel function → Google Gemini API (key stays on the server)
  └── Supabase     → table "records": 2026 campaigns, tasks, data edits, settings (live-synced across users)
```

| File | Purpose |
|---|---|
| `index.html` | Layout and styles |
| `engine.js` | Data cleaning, metrics, flags, forecast, the 2026 plan model, and the query engine |
| `app.js` | Pages, charts, timeline, saving, and the AI analyst |
| `data.json` | The provided 2025 dataset, packed |
| `api/chat.js` | Gemini proxy with model fallback |
| `api/config.js` | Public settings for the browser |
| `supabase/schema.sql` | Table, access rules and starting data (the 2026 plan and 3 tasks) |
| `DEPLOY.md` | Step-by-step free deployment guide |

**Deploy (free).** Full steps are in `DEPLOY.md`:
1. Put the code in a GitHub repository.
2. Create a Supabase project and run `supabase/schema.sql`.
3. Create a Gemini API key in Google AI Studio.
4. Import the repository into Vercel and add the environment variables `GEMINI_API_KEY`, `SUPABASE_URL` and `SUPABASE_ANON_KEY` (see `.env.example`).

**Run locally:** run `npx vercel dev` in the project folder.

**Degrades gracefully:**
- Without Supabase, changes are saved in each visitor's browser.
- Without a Gemini key, everything works except the AI panel, which says it is not switched on.

---

## 12. Tools used, and what was reused, modified and verified

| Tool | Plan | Used for |
|---|---|---|
| Claude (Anthropic) | [fill in your plan] | Analysis, model building, writing the deck content and the code |
| Google Gemini API (Google AI Studio) | Free tier | The embedded AI analyst |
| Supabase | Free tier | Database for campaigns, tasks and data edits |
| Vercel | Hobby (free) | Hosting and the `/api` functions |
| GitHub | Free | Code repository |
| Python (pandas) | Free | Data cleaning and verifying every figure |
| Node.js + Playwright | Free | Automated tests of the product |
| PowerPoint | [fill in] | Deck design and PDF export |

- **Reused:** the Supabase JavaScript client from a CDN. No templates or UI kits were used, and the charts are hand-written SVG.
- **Modified:** nothing third-party.
- **Verified:** every number in the deck, the README and the app was recomputed from the dataset in Python and cross-checked against the app's engine (section 13).

---

## 13. Testing

| Test | Result |
|---|---|
| App engine vs Python analysis | Match: 3,625 identified, 2,800 registrations, 2,500 confirmed, 2,050 visitors, 125 walk-ins, ₹2,74,000 spend. Plan: 10,556 visitors, 7,600 capacity, 8 lanes, ₹95 per visitor |
| Leads formula check | The per-channel model gives 7.67% of aware. One blended 2025 rate (0.525%) would give 7.26% and about 7,570 attendees, so the method is stated in A3 |
| Show-up calibration | 1,925 of 2,500 confirmed attended (77.0%), and no unconfirmed registrant attended |
| Browser tests (Playwright) | Every page at several dates; timeline drag, ±7 days, replay; task add; plan load; data edit and undo; tooltips; no console errors |
| AI loop (simulated Gemini) | Tool call → result returned → task proposed → saved only after Confirm → still there after reload |
| Gemini proxy | Missing key, model fallback, quota errors, rejected keys and bad requests handled |
| Live check | The deployed site answered questions with "Sources checked" in a few seconds |

---

## 14. Known limitations

- **Simulated data.** 2025 reach is daily reported reach, not unique people, so frequency is estimated.
- **No college, demographic or revenue fields.** The AI says so when asked.
- **Uplifts are judgement.** The 2026 uplifts are assumptions anchored to 2025's best channel. The bets are designed to test them with holdouts and pilots before scaling.
- **Straight-line pacing.** The dashboard's pacing compares registrations against a straight-line pace to the goal. The deck's 2026 milestones follow the 2025 registration curve.
- **Free AI quota.** The AI runs on Gemini's free tier, so many questions in a short time can hit a temporary limit. The app says so when this happens.
- **Open demo access.** Anyone with the link can edit campaigns, tasks and data. This is deliberate, so reviewers can test saving; a real team would add sign-in.
- **Supabase pauses unused free projects.** Restore the project from the Supabase dashboard if saving stops after a long idle period.
- **No 2026 actuals yet.** The 2026 campaigns are a plan; real 2026 data would replace the 2025 replay once the campaign runs.

---

## 15. Appendix: notes A1–A15 behind the slides

These are the same notes as appendix slides A and B in the deck. Each note is referenced by a small blue tag (A1, A2 …) on the slide it explains.

### Slide 1

**A1. Who we target first.** Student counts come from the Tamil Nadu Statistical Handbook 2022-23, AISHE and VIT Chennai. The awareness shares (60%, 45% and 32%) are our assumption about how much of each segment partnerships, ambassadors and digital channels can cover.

**A2. 2025 diagnosis.** Bars show 2025 cost per verified attendee, and red marks channels above the ₹134 average. 875 of 2,800 registrants never came. Paid social and creators took 56% of spend but brought 25% of attendees.

**A3. Attendance funnel: how reach and leads are calculated.**

- **Reach.** Each channel's 2026 spend buys reach at its own 2025 cost per 1,000 reach events, plus a 15% premium (our assumption). The 2026 base mix blends to ₹385 per 1,000 before the premium and ₹443 after it, so ₹10L buys 22.6L exposures, about 14 per aware student.
- **Leads.** Each channel keeps its own 2025 lead rate per exposure. Share of the 1,57,912 aware students who become leads = 1 − Π (1 − channel lead rate)^(channel reach ÷ aware pool) = 7.67%, so 12,106 leads, split across channels by reach × lead rate.
- **Why not one blended 2025 rate.** 3,500 campaign leads ÷ 6,66,297 reach = 0.525% per exposure, which would give 7.26% of aware and about 7,570 attendees. We don't use 0.544% (3,625 ÷ 6,66,297) either, because the 3,625 identified people include 125 walk-ins who were never campaign leads. The 2026 mix moves money from creators (0.35%) towards ambassadors (0.67%) and referrals (0.84%), so its blended rate is 0.556%. That is why the base is 8,182 and not lower.

| Channel | 2025 reach | 2025 leads | Leads per 1,000 | ₹ per 1,000 | 2026 base spend | 2026 reach | 2026 leads |
|---|---|---|---|---|---|---|---|
| College partnerships | 98,433 | 500 | 5.08 | ₹315 | ₹2,90,000 | 8,00,717 | 3,921 |
| Campus ambassadors | 89,152 | 600 | 6.73 | ₹471 | ₹2,00,000 | 3,69,159 | 2,395 |
| Student referrals* | 48,915 | 410 | 8.38 | ₹388 | ₹80,000 | 1,79,094 | 1,447 |
| Organic search | 45,091 | 290 | 6.43 | ₹310 | ₹50,000 | 1,40,034 | 868 |
| Community groups | 42,858 | 250 | 5.83 | ₹373 | ₹80,000 | 1,86,339 | 1,048 |
| Paid social | 2,00,922 | 960 | 4.78 | ₹463 | ₹2,00,000 | 3,75,731 | 1,731 |
| Creator partners | 1,40,926 | 490 | 3.48 | ₹419 | ₹1,00,000 | 2,07,702 | 696 |
| **Total** | **6,66,297** | **3,500** | **5.25** | **₹411** | **₹10,00,000** | **22,58,777** | **12,106** |

\* Referral leads are capped at 0.17 per registrant from the other channels (the 2025 ratio). In the base the cap (1,492) does not bind.

**A4. Sensitivity.** Each +15 points of reach-cost premium moves the base by about 900 to 1,200 attendees, while ±20% awareness moves it by about 1%. The cost input is the one to defend, and it comes straight from 2025 spend data.

**A5. Acquisition economics.** In the stretch, ₹9.3L buys 23.0L reach (₹405 per 1,000), and ₹0.7L funds the show-up and walk-in levers (Bets 1 and 5), which buy no reach. The stretch is cheaper per attendee because it converts people we have already reached.

**A6. Base → stretch.** The chart axis starts at 7,800. Components are rounded and sum to +2,373, against the +2,374 gap between 8,182 and 10,556.

**A7. Capacity.** Sized for everyone on site at the night show, using the 2025 gate pattern scaled to the target (5,900 base, 7,600 stretch). Entry lanes assume 300 scans per lane per hour at the busiest 15 minutes.

### Slide 2

**A8. Five bets: reconciliation to slide 1.** The bets add +2,511. Moving ₹1.3L off paid social and creators costs 181 attendees, and retargeting adds 43, which gives +2,373 ≈ +2,374 and the 10,556 stretch. Each college has one owner (a partnership lead or an ambassador), so no attendee is counted twice.

**A9. Prioritisation.** Score = 35% impact + 25% evidence + 20% cost + 10% ease + 10% scale, each rated 1–5 and scaled to 100. Cost is rated on lever spend per extra attendee against the 2025 average of ₹134: up to ₹60 = 5, up to ₹100 = 4, up to ₹200 = 3, above ₹200 = 2. Show-up costs ₹55, group pass ₹76, walk-in ₹93, ambassador ₹157 and referral ₹235 per extra attendee. Referral costs the most per extra attendee but ranks third on strong 2025 evidence.

**A10. Channel mix.** Channel changes net to +2,372 because of rounding. Paid social and creators shrink on purpose.

**A11. Budget and roadmap.** Retargeting through paid social and creators shrinks from ₹3L to ₹1.7L. Amber bars mark pilot or peak weeks. The referral loop starts in week 3, once there are registrants to invite friends.

### Slide 3

**A12. Show-up before the fest: a calibrated proxy.** Before the fest we cannot see attendance, so we read it through confirmations. In 2025, 2,500 of 2,800 registrations ended confirmed (89%), and 1,925 of those 2,500 attended (77.0%). No registrant who was not confirmed attended.

**Forecast attendees = confirmed registrants × 77% + walk-ins.** Channel rates refine the 77% as the mix changes, and gate scans replace the proxy on event days. A holdout of about 1,000 registrants detects a 5-point show-up gap with 80% power. Source: 2025 Registration History and Check-ins.

| Channel | Confirmed | Attended | Rate |
|---|---|---|---|
| College partnerships | 420 | 385 | 91.7% |
| Community groups | 185 | 165 | 89.2% |
| Organic search | 225 | 195 | 86.7% |
| Student referrals | 320 | 275 | 85.9% |
| Campus ambassadors | 480 | 390 | 81.3% |
| Creator partners | 290 | 175 | 60.3% |
| Paid social | 580 | 340 | 58.6% |
| **All channels** | **2,500** | **1,925** | **77.0%** |

**A13. Pacing rule (our rule, not a data finding).** Registrations against plan decide what happens to the budget, and every band has an action.

| Registrations vs plan | Status | Action |
|---|---|---|
| Above 105% | Ahead | Bring stretch spend forward |
| 95–105% | On track | Hold the plan |
| 85–95% | At risk | Move money from paid social and creators to partnerships and referrals (under ₹100 per attendee in 2025) |
| Below 85% | Off track | Drop the stretch, report against the base of 8,182, and hold unspent money until the week-9 read |

At any level, retargeting stops if it costs more than ₹200 per attendee (2025 paid social: ₹274) or opt-outs pass 5% (2025: 12%). Stop overrides scale, and we scale only when every condition passes. Every threshold is tied to a 2025 number or the model. Week 6 in the worked example is 92% of plan, which is "at risk", so ₹40k moves out of retargeting.

**A14. Milestones.** The plan follows the 2025 cumulative registration curve: 10% by week 3, 40% by week 6 and 65% by week 9. Decisions: week 3 read the pilots, week 6 scale or stop them, week 9 shift money to winners, week 12 run the show-up push.

**A15. Adaptive allocation.** Shifts stay inside ₹10L and the 7,600 ground capacity of the stretch case. Stop overrides scale. The worked example forecast is 9,347 registrations × 76% show-up + 499 walk-ins ≈ 7,600 attendees.
