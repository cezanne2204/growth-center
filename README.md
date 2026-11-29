# Growth Center: Attendee Growth for a Chennai College Fest

RISA Labs Growth APM assignment, **Challenge A: Attendee Growth**.

| Deliverable | Where |
|---|---|
| Three-slide strategy deck (PDF) | `risa_ppt_v2.pdf` (slides 1–3) |
| Working product: dashboard, campaign and task manager, embedded AI analyst | `https://<your-project>.vercel.app` (fill in after deploying) |
| This README | Research, assumptions, calculations, sources, framework, setup, tools, limitations. The notes referenced as A1–A15 on the slides are in the appendix at the end. |

---

## 1. The answer in one paragraph

With a ₹10L budget (2025 spent ₹2.74L), 2025 conversion rates say we can bring **8,182 unique attendees** (base, 4.0× 2025's 2,050). Converting interest we already win, through show-up reminders, group passes, a referral loop, ambassador pay per attendee and a walk-in push, stretches that to **10,556** (5.1×) for the same money. The venue must hold **7,600 people at once** with **8 entry lanes**. The binding constraint is budget, not audience: 1.58L students in Chennai are likely to hear of the fest, 15–19× the target.

---

## 2. Research and data sources

| Fact | Value | Source | Type |
|---|---|---|---|
| Students in Chennai metro (Chennai, Kancheepuram, Tiruvallur, Chengalpattu) | 3.55L | Tamil Nadu Statistical Handbook 2022-23, AISHE | Sourced |
| Engineering colleges | 113, about 1,280 students each | AISHE | Sourced |
| Students in 4 large universities | 91.5k (IIT Madras counted as 8,000) | University sites, VIT Chennai | Sourced |
| Arts and science students | 1.18L | TN Statistical Handbook | Sourced |
| WhatsApp utility message price in India | ₹0.115 per message | Meta business pricing | Sourced |
| Every 2025 rate (reach cost, lead rate, registration, confirmation, show-up, walk-ins, gate pattern) | see section 4 | Provided Attendee Dataset (CampusFest 2025) | Data |
| Awareness shares 60% / 45% / 32% | | Our coverage plan | **Assumption** |
| Reach-cost premium at 4× scale | +15% | Our judgement | **Assumption** |
| Group-pass, referral, ambassador and show-up uplifts | see section 5 | Anchored to 2025's best channel | **Assumption** |
| Pacing bands and actions (85% / 95% / 105%) | | Team decision rule | **Assumption** |

**Why Chennai:** dense colleges within one commute, a proven fest culture, and one partnership deal can reach 8,000–54,000 students at a large university.

---

## 3. Data cleaning (the provided 2025 dataset)

| Rule | Effect |
|---|---|
| Remove duplicate rows by ID | 2 marketing, 4 registration-history and 20 check-in duplicates removed |
| Count only `person_type = external` | 40 internal, 10 staff and 10 test people excluded |
| An attendee is a distinct external person with a check-in that is both `admitted` and `verified` | Re-entries and failed scans are not double counted |
| Registration status = latest status on or before the as-of date | No leakage from later dates |
| Targets = the target version in effect on the as-of date | The launch plan until 15 March, then the revised plan |
| Spend is net of vendor credits | 4 negative rows (−₹6,500) kept |

**Findings we deliberately did not use:** "early registrants show up less" is a channel-mix artefact. Emailed registrants showing up at the same rate as everyone else is not evidence about email, because emails only went to people who had not registered.

**2025 baseline after cleaning:** 3,625 identified people, 2,800 registrations, 2,500 confirmed, 1,925 registrants attended plus 125 walk-ins = 2,050 unique visitors, ₹2.74L spend (₹134 per attendee).

---

## 4. Detailed calculations

### 4.1 Audience

| Segment | Students | Aware (assumed) | Aware students |
|---|---|---|---|
| 4 large universities | 91.5k | 60% | 54.9k |
| Engineering colleges | 1.45L | 45% | 65.1k |
| Arts and science | 1.18L | 32% | 37.9k |
| **Total** | **3.55L** | **45%** | **1,57,912** |

### 4.2 Funnel (base case)

| Stage | Formula | Base | Stretch |
|---|---|---|---|
| Reach | Σ channel spend ÷ (channel's 2025 ₹ per 1,000 reach × 1.15) | 22.6L exposures (₹443 per 1,000) | 23.0L (₹405 per 1,000) |
| Leads | 1 − Π (1 − channel lead rate)^(channel reach ÷ aware pool) | 7.67% of aware = 12,106 | 8.1% = 12,785 |
| Registered | each channel's 2025 lead → registration rate | 10,149 (84%) | 11,368 (89%) |
| Attended | each channel's 2025 registration → attendance rate | 7,683 (76%) | 9,711 (85%) |
| Walk-ins | 2025 walk-in share (6.1%) on top | 499 | 844 (8% with the walk-in push) |
| **Unique attendees** | | **8,182** | **10,556** |
| Cost per attendee | ₹10L ÷ attendees | ₹122 | ₹95 |

The full per-channel working is in appendix A3.

### 4.3 Stretch: where the +2,374 comes from

| Change | Attendees |
|---|---|
| Move ₹1.3L out of paid social and creators | −181 |
| Bet 2: group passes via partnerships (15% cheaper reach, +3 pts registration) | +791 |
| Bet 3: referral loop (0.17 → 0.30 referred leads per registrant) | +446 |
| Bet 1: reminders (+6 pts show-up) | +633 |
| Bet 1: form completion (275 of 3,500 abandoned forms, one third recovered) | +268 |
| Bet 4: ambassadors paid per attendee (75% → 88% show-up) | +159 |
| Paid and creators as retargeting only (50% → 60% show-up) | +43 |
| Bet 5: walk-in push (6% → 8% walk-in share) | +214 |
| **Total (rounded)** | **+2,373 ≈ +2,374** |

### 4.4 Capacity, sized from the 2025 gate data

2025 peaked at 1,470 people on site and 111 scans in the busiest 15 minutes. Scaled by attendees (10,556 ÷ 2,050):

| | Base | Stretch |
|---|---|---|
| Ground capacity needed | 5,900 | 7,600 |
| Entry lanes (300 scans per lane per hour) | 6 | 8 |
| Peak 15-minute scans | 443 | 572 |
| Registrations needed per week (12 weeks) | 846 | 947 |

All 125 walk-ins in 2025 arrived in the 11am hour. The 6pm spike on day 1 was 400 re-entries, not new people.

---

## 5. Prioritisation framework

Weighted score out of 100 = 35% impact + 25% confidence in the 2025 evidence + 20% cost + 10% ease + 10% scale, each rated 1–5.

| Bet | Impact | Evidence | Cost | Ease | Scale | Score | Budget | Decision |
|---|---|---|---|---|---|---|---|---|
| 1. Show-up and form completion | 5 | 5 | 5 | 4 | 4 | 96 | ₹50k | Double down |
| 2. Group passes via partnerships | 5 | 4 | 4 | 3 | 5 | 87 | ₹3L | Double down |
| 3. Rewarded referral loop | 4 | 4 | 2 | 4 | 4 | 72 | ₹1.2L | Validate |
| 4. Ambassadors paid per attendee | 2 | 3 | 3 | 4 | 3 | 55 | ₹2L | Validate |
| 5. Late-morning walk-in push | 2 | 2 | 4 | 4 | 2 | 52 | ₹20k | Pilot |

Cost is rated on lever spend per extra attendee: up to ₹60 = 5, up to ₹100 = 4, up to ₹200 = 3, above ₹200 = 2.

**Rejected or cut:** paid social and creators shrink from ₹3L to ₹1.7L (56% of 2025 spend for 25% of attendees, and paid social caused 117 of 229 opt-outs). We also reject email blasts and extra awareness spend, because +20% awareness adds only about 1% more attendees.

---

## 6. The product: Growth Center

### 6.1 How it maps to the brief

| Brief asks for | Where it is |
|---|---|
| 1. Measure: funnel, campaign KPIs, targets vs actuals, conversion rates, budgets, projected outcomes | **Measure** page: pacing status, 4 KPI cards against targets, 7-step funnel with conversion rates, pacing chart, weekly momentum, spend by campaign, forecast attendance |
| 2. Diagnose: winners, losers, bottlenecks, drivers of change | **Diagnose** page: a decision card per campaign with its weakest funnel step, a cost-against-conversion quadrant, a last-7-days-vs-previous-7 drivers table, drop-off and opt-out charts, data-quality log |
| 3. Support decisions: prioritise, allocate, scale / change / stop | **Decide** page: the pacing rule with today's row highlighted, recommended money moves, the 2026 Chennai plan recomputed live, assumption sliders |
| 4. Manage execution, with data changes updating analytics | **Execute** page: editable 2026 campaigns (budget, owner, weeks, status) and a task board with owners and due dates. **Data** page: edit, add or delete any 2025 record, and every page recomputes. All changes persist. |
| 5. Embedded AI analyst and copilot | Side panel (Google Gemini): 11 tools reading live app data, what-if simulation, proposals that save only after the user clicks Confirm, and honest "the data can't answer this" replies |

### 6.2 What data it runs on

- **Measure, Diagnose and the AI** run on the provided CampusFest 2025 dataset, treated as the live campaign. The timeline at the top replays it: drag to any day and every number is recomputed from only the records dated up to then. This is how the team would see the campaign mid-flight, and it lets reviewers test with the original data, as the brief requires.
- **Decide and Execute** also run the 2026 Chennai plan. Its projection uses the same formulas as the deck, fed by 2025 rates, so editing 2025 data changes the plan too.

### 6.3 AI analyst design

- **How it works:** the browser sends the conversation and the tool definitions to `/api/chat`, a Vercel function that calls Gemini with the API key kept on the server. When Gemini asks for a tool, the browser runs it on the app's current data (including any edits) and sends the result back. This repeats until Gemini answers, up to 8 rounds.
- **Tools:** `get_overview`, `get_campaign_metrics`, `get_recent_changes`, `query_data` (filter, group, count, sum, average over any cleaned table), `get_weekly_pacing`, `get_data_quality`, `get_plan_2026`, `simulate_plan_change` (what-if, no save), `list_tasks`, `propose_task`, `propose_budget_change`.
- **Rules in its instructions:** use tools for every number, show the calculation, label evidence and assumptions separately, and say what data would be needed when it can't answer.
- **Execution is gated:** proposals appear as Confirm cards, and nothing is written until the user clicks Confirm.
- **Demo workflow (chips in the panel):** why did we miss the goal → where should money go (follow-up) → turn it into a task (confirm) → a question the data can't answer.

---

## 7. Architecture and setup

```
Browser (index.html + app.js + engine.js + data.json)
   │  all analytics computed in the browser from the 2025 data + saved edits
   ├── /api/config  → tells the page the Supabase URL/key and whether AI is on
   ├── /api/chat    → Vercel function → Google Gemini API (key stays on the server)
   └── Supabase     → table `records`: 2026 campaigns, tasks, data edits, settings (live-synced)
```

| File | What it is |
|---|---|
| `index.html` | Page layout and styles |
| `engine.js` | Data cleaning, metrics, flags, forecast and the 2026 plan model (same formulas as the deck) |
| `app.js` | Pages, charts, timeline, saving, and the AI analyst |
| `data.json` | The provided 2025 Attendee Dataset, packed |
| `api/chat.js` | Gemini proxy, with automatic fallback to another model if one is unavailable |
| `api/config.js` | Public settings for the browser |
| `supabase/schema.sql` | Creates the table, access rules and starting data |

**Deploy (free):** GitHub repository → Supabase project (run `supabase/schema.sql`) → Gemini API key from Google AI Studio → import the repository into Vercel and add the environment variables from `.env.example`.

**Run locally:** `npx vercel dev` in the project folder (needs a free Vercel login), then open the address it prints. Without any keys the app still runs: it saves in the browser and the AI panel says it is not switched on.

**Without Supabase** the app saves in each visitor's own browser. **Without a Gemini key** every page works except the AI panel.

## 8. Tools used

| Tool | Plan | Used for |
|---|---|---|
| Claude (claude.ai) | [fill in your plan] | Analysis, model building, writing the deck and the code |
| Google Gemini API via Google AI Studio | Free tier | The embedded AI analyst |
| Supabase | Free tier | Database for campaigns, tasks and data edits |
| Vercel | Hobby (free) | Hosting and the `/api` functions |
| GitHub | Free | Code repository |
| Python (pandas) | Free | Data cleaning and verifying every figure |
| Node.js + Playwright | Free | Automated tests |
| PowerPoint | [fill in] | Deck design and PDF export |

No templates were reused. Every number in the deck and dashboard was recomputed from the dataset and cross-checked between the Python analysis and the app's engine.

---

## 9. Testing

- **Engine against the analysis:** 3,625 identified, 2,800 registrations, 2,500 confirmed, 2,050 visitors, 125 walk-ins, ₹2,74,000 spend, plan 10,556 visitors, 7,600 capacity, 8 lanes. All match.
- **AI loop and storage tests:** with Gemini and Supabase simulated, the analyst called a data tool, proposed a task, the task saved only after Confirm, and it survived a page reload. The Gemini proxy was tested for a missing key, model fallback, quota errors and bad requests.
- **Browser tests:**
  - every page at several dates;
  - timeline drag, ±7 days and replay;
  - adding a task, loading the plan and editing a spend row (spend rose, then undo restored it);
  - tooltips, with no console errors.
- **Calibration checks:**
  - 1,925 of 2,500 confirmed attended (77.0%), and no unconfirmed registrant attended;
  - a single blended 2025 lead rate (0.525%) would give 7.26% capture and about 7,570 attendees, not 8,182 (see A3).

---

## 10. Known limitations

- **The data is simulated.** 2025 reach is daily reported reach, not unique people, so frequency is estimated.
- **We can't know who attendees are.** There is no college, demographic or revenue data, so the AI says it cannot answer questions like "which colleges did attendees come from".
- **Uplifts are judgement.** Every 2026 uplift is an assumption anchored to 2025's best channel. The bets are designed to test those assumptions with holdouts and pilots before scaling.
- **Pacing uses a straight line.** The dashboard compares registrations against a straight-line pace to the goal, while the deck's 2026 plan follows the 2025 registration curve.
- **The AI runs on Gemini's free tier.** Free quotas are limited, so many questions in a short time can hit a temporary limit, and the app says so when that happens.
- **Open demo access.** Anyone with the link can edit campaigns, tasks and data. This is intentional so reviewers can test saving, and a real team would add sign-in.
- **Supabase free projects pause when unused.** A free project can be paused after a period of inactivity. Open the Supabase dashboard and restore it before a demo.
- **No 2026 actuals yet.** 2026 campaigns are a plan, and actuals would replace the 2025 replay once the campaign runs.

---

## Appendix: notes behind the slides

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
