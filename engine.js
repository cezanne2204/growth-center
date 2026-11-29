// ===== Growth Center metrics engine (pure functions over the dataset) =====
const T0 = Date.UTC(2025, 0, 1);
const fmtT = m => { if (m == null) return ''; const d = new Date(T0 + m * 60000); return d.toISOString().slice(0, 16).replace('T', ' '); };
const fmtD = m => fmtT(m).slice(0, 10);
const parseT = s => { if (s == null || s === '') return null; if (typeof s === 'number') return s; const t = Date.parse(String(s).trim().replace(' ', 'T') + (String(s).length <= 10 ? 'T00:00:00Z' : 'Z')); return isNaN(t) ? null : Math.round((t - T0) / 60000); };
const dayEnd = s => parseT(s) + 1439;

const SCHEMA = {
  marketing: { id: 'activity_id', label: 'Daily Marketing', fields: [['activity_id','s'],['campaign_id','s'],['activity_date','t'],['impressions','n'],['clicks','n'],['reported_reach','n'],['landing_page_sessions','n'],['registration_starts','n'],['marketing_spend_inr','n'],['platform','s']] },
  people: { id: 'person_id', label: 'People', fields: [['person_id','s'],['person_name','s'],['person_type','s'],['first_seen_at','t'],['first_touch_source','s'],['first_campaign_id','s']] },
  interactions: { id: 'interaction_id', label: 'Interest and Engagement', fields: [['interaction_id','s'],['person_id','s'],['campaign_id','s'],['occurred_at','t'],['event_type','s']] },
  registrations: { id: 'registration_id', label: 'Registrations', fields: [['registration_id','s'],['person_id','s'],['campaign_id','s'],['registered_at','t']] },
  history: { id: 'history_id', label: 'Registration History', fields: [['history_id','s'],['registration_id','s'],['person_id','s'],['campaign_id','s'],['effective_at','t'],['status','s']] },
  checkins: { id: 'event_id', label: 'Check-ins', fields: [['event_id','s'],['person_id','s'],['registration_id','s'],['campaign_id','s'],['occurred_at','t'],['result','s'],['verification','s'],['source','s']] },
  targets: { id: 'target_version', label: 'Targets', fields: [['effective_at','t'],['identified_external_people_goal','n'],['registration_goal','n'],['unique_external_visitors_goal','n'],['marketing_budget_inr','n'],['target_version','s']] },
  campaigns: { id: 'campaign_id', label: 'Campaigns', fields: [['campaign_id','s'],['campaign_name','s'],['channel','s'],['target_audience','s'],['objective','s'],['owner_id','s'],['owner_name','s'],['planned_start_at','t'],['planned_end_at','t']] },
};

// Turn the packed arrays into objects, keep raw (with duplicates) for data-quality reporting.
function inflate(RAW) {
  const out = {};
  for (const [t, s] of Object.entries(SCHEMA)) {
    const src = RAW[t];
    out[t] = src.map(r => { const o = {}; s.fields.forEach(([f], i) => { o[f] = r[i] === undefined ? null : r[i]; }); return o; });
  }
  return out;
}

// Apply saved edits (set / add / delete by id) on top of the original data.
function applyEdits(base, edits) {
  const out = {};
  for (const t of Object.keys(SCHEMA)) out[t] = base[t].map(r => ({ ...r }));
  const sorted = [...edits].sort((a, b) => (a.at || 0) - (b.at || 0));
  for (const e of sorted) {
    const s = SCHEMA[e.table]; if (!s) continue;
    const rows = out[e.table];
    if (e.op === 'add') rows.push({ ...e.row });
    else if (e.op === 'delete') out[e.table] = rows.filter(r => String(r[s.id]) !== String(e.rid));
    else if (e.op === 'set') rows.forEach(r => { if (String(r[s.id]) === String(e.rid)) Object.assign(r, e.row); });
  }
  return out;
}

// Clean: dedupe by id (first wins), index lookups.
function clean(D) {
  const dq = {};
  const C = {};
  for (const [t, s] of Object.entries(SCHEMA)) {
    const seen = new Set(); const keep = [];
    for (const r of D[t]) { const k = String(r[s.id]); if (seen.has(k)) continue; seen.add(k); keep.push(r); }
    dq[t] = { raw: D[t].length, kept: keep.length, duplicates: D[t].length - keep.length };
    C[t] = keep;
  }
  C.personById = new Map(C.people.map(p => [p.person_id, p]));
  C.campById = new Map(C.campaigns.map(c => [c.campaign_id, c]));
  C.histByReg = new Map();
  for (const h of C.history) { if (!C.histByReg.has(h.registration_id)) C.histByReg.set(h.registration_id, []); C.histByReg.get(h.registration_id).push(h); }
  for (const arr of C.histByReg.values()) arr.sort((a, b) => a.effective_at - b.effective_at || String(a.history_id).localeCompare(String(b.history_id)));
  C.isExternal = id => { const p = C.personById.get(id); return !!p && p.person_type === 'external'; };
  C.dq = dq;
  C.targets.sort((a, b) => a.effective_at - b.effective_at);
  return C;
}

function statusAsOf(C, regId, T) {
  const h = C.histByReg.get(regId) || []; let s = null;
  for (const x of h) { if (x.effective_at <= T) s = x.status; else break; }
  return s || 'no status yet';
}

const sum = a => a.reduce((x, y) => x + (Number(y) || 0), 0);
const div = (a, b) => b ? a / b : null;

// Core snapshot at as-of time T (minutes). Nothing after T is used.
function snapshot(C, T, opt = {}) {
  const showAssump = opt.showRate ?? 0.77; // planning assumption for forecasts before the event
  const walkShare = opt.walkShare ?? 0.06;
  const ev = opt.event;
  const target = [...C.targets].filter(t => t.effective_at <= T).pop() || C.targets[0];
  const extPeople = C.people.filter(p => p.person_type === 'external' && p.first_seen_at != null && p.first_seen_at <= T);
  const regs = C.registrations.filter(r => r.registered_at <= T && C.isExternal(r.person_id));
  const regStatus = new Map(regs.map(r => [r.registration_id, statusAsOf(C, r.registration_id, T)]));
  const statusMix = {}; for (const s of regStatus.values()) statusMix[s] = (statusMix[s] || 0) + 1;
  const validCk = C.checkins.filter(k => k.occurred_at <= T && k.result === 'admitted' && k.verification === 'verified' && C.isExternal(k.person_id));
  const visitors = new Set(validCk.map(k => k.person_id));
  const regPersons = new Set(regs.map(r => r.person_id));
  const walkIns = [...visitors].filter(p => !regPersons.has(p)).length;
  const spendRows = C.marketing.filter(m => m.activity_date <= T);
  const spend = sum(spendRows.map(m => m.marketing_spend_inr));
  const confirmed = statusMix.confirmed || 0;
  const eventStarted = ev && T >= ev.starts;
  const forecast = eventStarted ? visitors.size : Math.round(confirmed * showAssump / (1 - walkShare));
  const regPersonsAttended = regs.filter(r => visitors.has(r.person_id)).length;
  return {
    as_of: fmtT(T), target_version: target.target_version,
    targets: { identified: target.identified_external_people_goal, registrations: target.registration_goal, visitors: target.unique_external_visitors_goal, budget: target.marketing_budget_inr },
    actual: { identified: extPeople.length, registrations: regs.length, confirmed, visitors: visitors.size, walk_ins: walkIns, registered_attended: regPersonsAttended, spend },
    attainment: { identified: div(extPeople.length, target.identified_external_people_goal), registrations: div(regs.length, target.registration_goal), visitors: div(visitors.size, target.unique_external_visitors_goal), budget_used: div(spend, target.marketing_budget_inr) },
    status_mix: statusMix,
    rates: { lead_to_registration: div(regs.length, extPeople.filter(p => p.first_touch_source === 'campaign').length), registrant_show_up: eventStarted ? div(regPersonsAttended, regs.length) : null, confirmed_share: div(confirmed, regs.length) },
    forecast_visitors: forecast, forecast_basis: eventStarted ? 'actual verified check-ins' : `confirmed × ${Math.round(showAssump * 100)}% assumed show-up ÷ (1 − ${Math.round(walkShare * 100)}% walk-in share)`,
    event_started: !!eventStarted,
    _regs: regs, _regStatus: regStatus, _visitors: visitors, _ext: extPeople, _validCk: validCk,
  };
}

// Per-campaign metrics + scale / change / stop flags.
function campaignMetrics(C, S, T) {
  const res = [];
  const leadsBy = {}; for (const p of S._ext) if (p.first_touch_source === 'campaign' && p.first_campaign_id) leadsBy[p.first_campaign_id] = (leadsBy[p.first_campaign_id] || 0) + 1;
  const optBy = {}; for (const i of C.interactions) if (i.event_type === 'opted_out' && i.occurred_at <= T && C.isExternal(i.person_id) && i.campaign_id) optBy[i.campaign_id] = (optBy[i.campaign_id] || 0) + 1;
  for (const c of C.campaigns) {
    const mk = C.marketing.filter(m => m.campaign_id === c.campaign_id && m.activity_date <= T);
    const regs = S._regs.filter(r => r.campaign_id === c.campaign_id);
    const st = {}; for (const r of regs) { const s = S._regStatus.get(r.registration_id); st[s] = (st[s] || 0) + 1; }
    const attended = regs.filter(r => S._visitors.has(r.person_id)).length;
    const spend = sum(mk.map(m => m.marketing_spend_inr)), reach = sum(mk.map(m => m.reported_reach));
    const leads = leadsBy[c.campaign_id] || 0;
    const m = {
      campaign_id: c.campaign_id, campaign: c.campaign_name, channel: c.channel, owner: c.owner_name,
      spend, impressions: sum(mk.map(m => m.impressions)), clicks: sum(mk.map(m => m.clicks)), reach_events: reach,
      sessions: sum(mk.map(m => m.landing_page_sessions)), form_starts: sum(mk.map(m => m.registration_starts)),
      leads, registrations: regs.length, confirmed: st.confirmed || 0, cancelled: st.cancelled || 0, waitlisted: st.waitlisted || 0, interested: st.interested || 0,
      attended, opt_outs: optBy[c.campaign_id] || 0,
    };
    m.lead_to_reg = div(m.registrations, leads); m.confirmed_rate = div(m.confirmed, m.registrations);
    m.show_up = S.event_started ? div(attended, m.registrations) : null;
    m.cost_per_lead = div(spend, leads); m.cost_per_reg = div(spend, m.registrations);
    m.cost_per_attendee = S.event_started ? div(spend, attended) : null; m.cost_per_confirmed = div(spend, m.confirmed);
    m.leads_per_1k_reach = div(leads * 1000, reach); m.opt_out_rate = div(m.opt_outs, leads);
    res.push(m);
  }
  // portfolio averages for flags
  const tot = k => sum(res.map(r => r[k]));
  const avgCost = S.event_started ? div(tot('spend'), tot('attended')) : div(tot('spend'), tot('confirmed'));
  const avgConv = S.event_started ? div(tot('attended'), tot('registrations')) : div(tot('confirmed'), tot('registrations'));
  for (const m of res) {
    const cost = S.event_started ? m.cost_per_attendee : m.cost_per_confirmed;
    const conv = S.event_started ? m.show_up : m.confirmed_rate;
    let flag = 'Change', why = [];
    if (m.registrations < 20) { flag = 'Too early'; why.push('fewer than 20 registrations'); }
    else if ((cost != null && avgCost && cost >= 2 * avgCost) || (m.opt_out_rate != null && m.opt_out_rate >= 0.08)) { flag = 'Stop'; if (cost >= 2 * avgCost) why.push(`cost ₹${Math.round(cost)} ≥ 2× average ₹${Math.round(avgCost)}`); if (m.opt_out_rate >= 0.08) why.push(`opt-outs ${(m.opt_out_rate * 100).toFixed(1)}% ≥ 8%`); }
    else if (cost != null && avgCost && cost <= avgCost && conv != null && conv >= avgConv) { flag = 'Scale'; why.push(`cost ₹${Math.round(cost)} ≤ average ₹${Math.round(avgCost)} and ${S.event_started ? 'show-up' : 'confirmed rate'} ${(conv * 100).toFixed(0)}% ≥ average ${(avgConv * 100).toFixed(0)}%`); }
    else { why.push(`cost ₹${cost != null ? Math.round(cost) : '—'} vs average ₹${avgCost ? Math.round(avgCost) : '—'}; ${S.event_started ? 'show-up' : 'confirmed rate'} ${conv != null ? (conv * 100).toFixed(0) + '%' : '—'} vs ${(avgConv * 100).toFixed(0)}%`); }
    m.flag = flag; m.flag_reason = why.join('; ');
    // bottleneck: worst stage relative to portfolio
    const stages = [['lead → registration', m.lead_to_reg, div(tot('registrations'), tot('leads'))], [S.event_started ? 'registration → attendance' : 'registration → confirmed', conv, avgConv]];
    let worst = null; for (const [n, v, a] of stages) { if (v == null || a == null) continue; const gap = v - a; if (!worst || gap < worst[1]) worst = [n, gap]; }
    m.bottleneck = worst && worst[1] < 0 ? `${worst[0]} (${(worst[1] * 100).toFixed(0)} pts below average)` : 'none below average';
  }
  return { campaigns: res, portfolio: { cost_basis: S.event_started ? 'per verified attendee' : 'per confirmed registrant', avg_cost: avgCost, avg_conversion: avgConv } };
}

// Weekly series for pacing charts.
function weekly(C, T, startT) {
  const weeks = []; const end = T;
  for (let w = startT; w <= end; w += 7 * 1440) weeks.push(w);
  const regT = C.registrations.filter(r => C.isExternal(r.person_id)).map(r => r.registered_at).sort((a, b) => a - b);
  const spendRows = C.marketing.map(m => [m.activity_date, m.marketing_spend_inr]);
  return weeks.map(w => { const e = Math.min(w + 7 * 1440 - 1, end); return { week_start: fmtD(w), cum_registrations: regT.filter(t => t <= e).length, cum_spend: sum(spendRows.filter(([t]) => t <= e).map(x => x[1])) }; });
}

// Data-quality summary (what was excluded and why).
function dataQuality(C, T) {
  const ck = C.checkins.filter(k => k.occurred_at <= T);
  const notExt = ck.filter(k => !C.isExternal(k.person_id)).length;
  const bad = ck.filter(k => C.isExternal(k.person_id) && !(k.result === 'admitted' && k.verification === 'verified')).length;
  const types = {}; for (const p of C.people) types[p.person_type] = (types[p.person_type] || 0) + 1;
  const negSpend = C.marketing.filter(m => m.marketing_spend_inr < 0);
  const intRegs = C.registrations.filter(r => !C.isExternal(r.person_id)).length;
  return { duplicates_removed: Object.fromEntries(Object.entries(C.dq).map(([k, v]) => [k, v.duplicates])), people_by_type: types, checkin_scans_excluded_non_external: notExt, checkin_scans_excluded_not_admitted_verified: bad, registrations_excluded_non_external: intRegs, negative_spend_rows: negSpend.length, negative_spend_total: sum(negSpend.map(m => m.marketing_spend_inr)) };
}

// ===== 2026 plan model (same formulas as the planning sheet) =====
const PLAN_DEFAULTS = { students: { engineering: 144624, universities: 91537, arts: 118466 }, aware: { engineering: 0.45, universities: 0.60, arts: 0.32 }, premium: 0.15, capacity: { scans_per_lane_hour: 300 } };
const CHANNEL_OF = { 'College Partnerships': 'C04', 'Campus Ambassadors': 'C01', 'Student Referrals': 'C05', 'Organic Search': 'C06', 'Community Groups': 'C07', 'Paid Social': 'C02', 'Creator Partners': 'C03' };

function planModel(C, camps26, inputs = PLAN_DEFAULTS) {
  // 2025 channel rates from the (possibly edited) data, final state
  const T = 1e9; const S = snapshot(C, T, {}); const cm = campaignMetrics(C, { ...S, event_started: true }, T).campaigns;
  const rate = {}; for (const m of cm) rate[m.campaign_id] = m;
  const totLeads = sum(cm.map(m => m.leads)), totRegs = sum(cm.map(m => m.registrations));
  const walk25 = div(S.actual.walk_ins, S.actual.visitors) || 0.06;
  const refRatio25 = div(rate.C05?.leads || 0, totRegs - (rate.C05?.registrations || 0)) || 0.17;
  const active = c => c.status !== 'Stopped';
  const byChan = {}; const prog = { showup: false, walkin: false };
  for (const c of camps26.filter(active)) {
    if (c.channel === 'Show-up programme') { if (Number(c.budget) > 0) prog.showup = true; continue; }
    if (c.channel === 'Walk-in push') { if (Number(c.budget) > 0) prog.walkin = true; continue; }
    const id = CHANNEL_OF[c.channel]; if (!id) continue; byChan[id] = (byChan[id] || 0) + Number(c.budget || 0);
  }
  const lever = n => camps26.some(c => active(c) && (c.levers || []).includes(n));
  const L = { group_pass: lever('group_pass'), referral_loop: lever('referral_loop'), ambassador_pay: lever('ambassador_pay'), retargeting: lever('retargeting'), showup: prog.showup, walkin: prog.walkin };
  const pool = inputs.students.engineering * inputs.aware.engineering + inputs.students.universities * inputs.aware.universities + inputs.students.arts * inputs.aware.arts;
  const run = (useLevers) => {
    const rows = [];
    for (const [id, spend] of Object.entries(byChan)) {
      const r = rate[id]; if (!r || !r.reach_events || !r.leads) continue;
      let cpr = r.spend / r.reach_events * 1000 * (1 + inputs.premium);
      if (useLevers && L.group_pass && id === 'C04') cpr *= 0.85;
      rows.push({ id, name: r.campaign, spend, cpr, reach: spend / cpr * 1000, p: r.leads / r.reach_events, l2r: r.lead_to_reg, r2a: r.show_up });
    }
    const totR = sum(rows.map(x => x.reach));
    const capture = 1 - Math.exp(sum(rows.map(x => x.reach / pool * Math.log(1 - x.p))));
    const leadsTot = pool * capture; const w = sum(rows.map(x => x.reach * x.p));
    const form = useLevers && L.showup ? 275 / 3500 / 3 : 0;
    for (const x of rows) {
      x.leads = w ? leadsTot * x.reach * x.p / w : 0;
      let l2r = x.l2r + form; if (useLevers && L.group_pass && x.id === 'C04') l2r += 0.03; x.l2r_used = Math.min(l2r, 0.95);
      let r2a = x.r2a; const up = useLevers && L.showup ? 0.06 : 0;
      if (useLevers && L.ambassador_pay && x.id === 'C01') r2a = 0.88; else if (useLevers && L.retargeting && (x.id === 'C02' || x.id === 'C03')) r2a = 0.60; else r2a = Math.min(r2a + up, 0.9);
      x.r2a_used = r2a;
    }
    const ref = rows.find(x => x.id === 'C05');
    if (ref) { const other = sum(rows.filter(x => x.id !== 'C05').map(x => x.leads * x.l2r_used)); ref.leads = Math.min(ref.leads, other * (useLevers && L.referral_loop ? 0.30 : refRatio25)); }
    for (const x of rows) { x.registrations = x.leads * x.l2r_used; x.attendees = x.registrations * x.r2a_used; }
    const ws = useLevers && L.walkin ? 0.08 : walk25;
    const att = sum(rows.map(x => x.attendees)); const visitors = att / (1 - ws);
    return { pool: Math.round(pool), reach: Math.round(totR), exposures_per_aware: totR / pool, capture, leads: Math.round(sum(rows.map(x => x.leads))), registrations: Math.round(sum(rows.map(x => x.registrations))), campaign_attendees: Math.round(att), walk_ins: Math.round(visitors - att), visitors: Math.round(visitors), channels: rows.map(x => ({ channel: x.name, spend: x.spend, cost_per_1k_reach: Math.round(x.cpr), reach: Math.round(x.reach), leads: Math.round(x.leads), lead_to_reg: +x.l2r_used.toFixed(3), registrations: Math.round(x.registrations), show_up: +x.r2a_used.toFixed(3), attendees: Math.round(x.attendees) })) };
  };
  const totalBudget = sum(camps26.filter(active).map(c => Number(c.budget || 0)));
  const base = run(false), plan = run(true);
  const scale = plan.visitors / 2050; // 2025 gate pattern scaled
  const capacity = { ground_capacity_needed: Math.ceil(1470 * scale / 100) * 100, entry_lanes: Math.ceil(111 * scale * 4 / inputs.capacity.scans_per_lane_hour), peak_15min_scans: Math.round(111 * scale), registrations_per_week: Math.round(plan.registrations / 12) };
  return { total_budget: totalBudget, budget_cap: 1000000, levers_active: L, assumptions: { aware_pool: Math.round(pool), cost_per_reach_premium: inputs.premium, referral_ratio_2025: +refRatio25.toFixed(3), walk_in_share_2025: +walk25.toFixed(3) }, without_levers: base, with_levers: plan, cost_per_visitor: Math.round(totalBudget / plan.visitors), capacity };
}

// Generic query tool for the AI and the Data tab.
function queryData(C, S, q) {
  const T = S ? parseT(S.as_of) : 1e9;
  const tables = {
    people: () => C.people.map(p => ({ ...p, external: p.person_type === 'external' })),
    registrations: () => C.registrations.map(r => ({ ...r, external: C.isExternal(r.person_id), status_as_of: statusAsOf(C, r.registration_id, T), attended: S ? S._visitors.has(r.person_id) : null, campaign_name: C.campById.get(r.campaign_id)?.campaign_name })),
    history: () => C.history,
    checkins: () => C.checkins.map(k => ({ ...k, external: C.isExternal(k.person_id), valid: k.result === 'admitted' && k.verification === 'verified', hour: Math.floor(((k.occurred_at % 1440) + 1440) % 1440 / 60), day: fmtD(k.occurred_at) })),
    interactions: () => C.interactions.map(i => ({ ...i, external: C.isExternal(i.person_id) })),
    marketing: () => C.marketing.map(m => ({ ...m, campaign_name: C.campById.get(m.campaign_id)?.campaign_name, week: fmtD(m.activity_date - (((Math.floor(m.activity_date / 1440) + 3) % 7) * 1440)) })),
    campaigns: () => C.campaigns, targets: () => C.targets,
  };
  if (!tables[q.table]) throw new Error('Unknown table. Use one of: ' + Object.keys(tables).join(', '));
  let rows = tables[q.table]();
  const timeF = new Set(['activity_date','first_seen_at','occurred_at','registered_at','effective_at','planned_start_at','planned_end_at']);
  for (const f of (q.filters || [])) {
    let v = f.value; if (timeF.has(f.field) && typeof v === 'string') v = f.op.startsWith('<') ? dayEnd(v) : parseT(v);
    else if (f.op === 'in' && typeof v === 'string') v = v.split(',').map(s => s.trim());
    else if (['>', '>=', '<', '<='].includes(f.op) && typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v))) v = Number(v);
    rows = rows.filter(r => { const x = r[f.field]; switch (f.op) { case '=': return String(x) === String(v); case '!=': return String(x) !== String(v); case '>': return x > v; case '>=': return x >= v; case '<': return x < v; case '<=': return x <= v; case 'in': return (Array.isArray(v) ? v : [v]).map(String).includes(String(x)); case 'contains': return String(x ?? '').toLowerCase().includes(String(v).toLowerCase()); default: throw new Error('Bad op ' + f.op); } });
  }
  if (q.as_of_filter !== false && S) { const tf = { people: 'first_seen_at', registrations: 'registered_at', history: 'effective_at', checkins: 'occurred_at', interactions: 'occurred_at', marketing: 'activity_date' }[q.table]; if (tf) rows = rows.filter(r => r[tf] == null || r[tf] <= T); }
  const metric = q.metric || 'count';
  const agg = rs => { if (metric === 'count') return rs.length; const [k, f] = metric.split(':'); if (k === 'count_distinct') return new Set(rs.map(r => r[f])).size; const vals = rs.map(r => Number(r[f])).filter(v => !isNaN(v)); if (k === 'sum') return sum(vals); if (k === 'avg') return vals.length ? +(sum(vals) / vals.length).toFixed(3) : null; if (k === 'min') return Math.min(...vals); if (k === 'max') return Math.max(...vals); throw new Error('Bad metric ' + metric); };
  if (!q.group_by || !q.group_by.length) return { rows_matched: rows.length, value: agg(rows), sample: rows.slice(0, Math.min(q.limit || 0, 20)).map(r => { const o = { ...r }; for (const k of Object.keys(o)) if (timeF.has(k)) o[k] = fmtT(o[k]); return o; }) };
  const g = new Map(); for (const r of rows) { const key = q.group_by.map(f => timeF.has(f) ? fmtD(r[f]) : r[f]).join(' | '); if (!g.has(key)) g.set(key, []); g.get(key).push(r); }
  const out = [...g.entries()].map(([k, rs]) => ({ group: k, value: agg(rs) })).sort((a, b) => (b.value ?? 0) - (a.value ?? 0)).slice(0, q.limit || 50);
  return { rows_matched: rows.length, group_by: q.group_by, metric, groups: out };
}
