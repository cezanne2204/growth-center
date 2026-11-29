// ===== Growth Center UI =====
const RAW = window.RAW_DATA;
const BASE = inflate(RAW);
const EVENT = RAW.event;
const DAY = 1440;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = v => v == null || isNaN(v) ? '—' : '₹' + Math.round(v).toLocaleString('en-IN');
const num = v => v == null || isNaN(v) ? '—' : Math.round(v).toLocaleString('en-IN');
const pct = (v, d = 0) => v == null || isNaN(v) ? '—' : (v * 100).toFixed(d) + '%';
const short = v => v >= 100000 ? (v / 100000).toFixed(v >= 1000000 ? 1 : 2).replace(/\.?0+$/, '') + 'L' : v >= 1000 ? (v / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : String(Math.round(v));
const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const $ = s => document.querySelector(s);
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const nice = iso => { const [y, m, d] = iso.split('-').map(Number); return `${d} ${MON[m - 1]} ${y}`; };
const niceShort = iso => { const [, m, d] = iso.split('-').map(Number); return `${d} ${MON[m - 1]}`; };
const COL = { navy: '#0F1B33', blue: '#1F5FA8', sky: '#5B8FCB', good: '#2F7D4F', warn: '#B86E00', bad: '#B3261E', grey: '#9AA5B1', grid: '#E6EAF0' };

const DEFAULT_PLAN = [
  { name: 'College partnerships + group passes', channel: 'College Partnerships', levers: ['group_pass'], bet: 2, owner: 'Nisha Rao', budget: 300000, status: 'Active', start_week: 1, end_week: 10 },
  { name: 'Campus ambassadors, paid per attendee', channel: 'Campus Ambassadors', levers: ['ambassador_pay'], bet: 4, owner: 'Meera Iyer', budget: 200000, status: 'Active', start_week: 1, end_week: 12 },
  { name: 'Rewarded referral loop', channel: 'Student Referrals', levers: ['referral_loop'], bet: 3, owner: 'Dev Malhotra', budget: 120000, status: 'Active', start_week: 3, end_week: 12 },
  { name: 'Organic search', channel: 'Organic Search', levers: [], bet: null, owner: 'Arjun Verma', budget: 60000, status: 'Active', start_week: 1, end_week: 12 },
  { name: 'Community groups', channel: 'Community Groups', levers: [], bet: null, owner: 'Dev Malhotra', budget: 80000, status: 'Active', start_week: 2, end_week: 12 },
  { name: 'Paid social, retargeting only', channel: 'Paid Social', levers: ['retargeting'], bet: null, owner: 'Arjun Verma', budget: 120000, status: 'Active', start_week: 4, end_week: 11 },
  { name: 'Creator partners, retargeting-led', channel: 'Creator Partners', levers: ['retargeting'], bet: null, owner: 'Arjun Verma', budget: 50000, status: 'Active', start_week: 4, end_week: 11 },
  { name: 'Show-up and form-completion programme', channel: 'Show-up programme', levers: [], bet: 1, owner: 'Meera Iyer', budget: 50000, status: 'Active', start_week: 1, end_week: 12 },
  { name: 'Late-morning walk-in push', channel: 'Walk-in push', levers: [], bet: 5, owner: 'Nisha Rao', budget: 20000, status: 'Active', start_week: 12, end_week: 12 },
];
const CHANNELS = ['College Partnerships', 'Campus Ambassadors', 'Student Referrals', 'Organic Search', 'Community Groups', 'Paid Social', 'Creator Partners', 'Show-up programme', 'Walk-in push'];
const LEVERS = { group_pass: 'Group passes', ambassador_pay: 'Pay per attendee', referral_loop: 'Referral reward', retargeting: 'Retargeting only' };
const LAST_DAY = Math.floor((EVENT.history_end - EVENT.history_start) / DAY);

const state = { tab: 'measure', day: LAST_DAY, edits: [], tasks: [], plan: [], settings: { aware: { ...PLAN_DEFAULTS.aware }, premium: PLAN_DEFAULTS.premium, showRate: 0.77 }, chat: [], pending: [], dataTable: 'marketing', dataSearch: '', editing: null, aiOpen: true, mode: 'starting' };
let C = clean(applyEdits(BASE, []));

// ---------- storage: Supabase (shared), else this browser ----------
const LOCAL_KEY = 'growth_center_v1';
const Store = {
  sb: null,
  async init() {
    let cfg = {};
    try { const r = await fetch('/api/config'); if (r.ok) cfg = await r.json(); } catch (e) { cfg = {}; }
    window.APP_CONFIG = cfg;
    if (cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase && window.supabase.createClient) {
      try {
        this.sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey);
        await this.load();
        state.mode = 'shared';
        this.sb.channel('records-changes').on('postgres_changes', { event: '*', schema: 'public', table: 'records' }, () => { clearTimeout(this._t); this._t = setTimeout(() => this.load().then(render).catch(() => {}), 300); }).subscribe();
      } catch (e) { console.error('Supabase unavailable, using this browser instead:', e); this.sb = null; }
    }
    if (!this.sb) {
      state.mode = 'browser';
      try { const j = JSON.parse(localStorage.getItem(LOCAL_KEY) || 'null'); if (j) Object.assign(state, { tasks: j.tasks || [], plan: j.plan || [], edits: j.edits || [], settings: { ...state.settings, ...(j.settings || {}) } }); } catch (e) {}
      rebuild();
    }
    render();
  },
  async load() {
    const { data, error } = await this.sb.from('records').select('coll,id,data').limit(5000);
    if (error) throw error;
    const by = { tasks: [], plan26: [], edits: [] }; let settings = null;
    for (const r of data || []) { if (r.coll === 'settings') { if (r.id === 'plan') settings = r.data; } else if (by[r.coll]) by[r.coll].push({ id: r.id, ...r.data }); }
    state.tasks = by.tasks; state.plan = by.plan26; state.edits = by.edits; if (settings) state.settings = { ...state.settings, ...settings };
    rebuild();
  },
  saveLocal() { try { localStorage.setItem(LOCAL_KEY, JSON.stringify({ tasks: state.tasks, plan: state.plan, edits: state.edits, settings: state.settings })); } catch (e) {} },
  async put(coll, id, data) {
    if (this.sb) { const { error } = await this.sb.from('records').upsert({ coll, id, data, updated_at: new Date().toISOString() }); if (error) { toast('Could not save: ' + error.message); return false; } await this.load(); render(); return true; }
    const key = { tasks: 'tasks', plan26: 'plan', edits: 'edits' }[coll]; const arr = state[key]; const i = arr.findIndex(x => x.id === id);
    if (i >= 0) arr[i] = { id, ...data }; else arr.push({ id, ...data }); if (coll === 'edits') rebuild(); this.saveLocal(); render(); return true;
  },
  async del(coll, id) {
    if (this.sb) { const { error } = await this.sb.from('records').delete().eq('coll', coll).eq('id', id); if (error) { toast('Could not delete: ' + error.message); return false; } await this.load(); render(); return true; }
    const key = { tasks: 'tasks', plan26: 'plan', edits: 'edits' }[coll]; state[key] = state[key].filter(x => x.id !== id); if (coll === 'edits') rebuild(); this.saveLocal(); render(); return true;
  },
  async settings(data) {
    state.settings = { ...state.settings, ...data };
    if (this.sb) { const { error } = await this.sb.from('records').upsert({ coll: 'settings', id: 'plan', data: state.settings, updated_at: new Date().toISOString() }); if (error) toast('Could not save settings: ' + error.message); }
    else this.saveLocal();
  },
};
function rebuild() { C = clean(applyEdits(BASE, state.edits)); }
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(() => t.classList.remove('on'), 3200); }

// ---------- time & derived data ----------
const asOfISO = (day = state.day) => fmtD(EVENT.history_start + day * DAY);
const T = () => dayEnd(asOfISO());
function snap(t = T()) { return snapshot(C, t, { event: EVENT, showRate: state.settings.showRate }); }
function plan() { return planModel(C, state.plan, { ...PLAN_DEFAULTS, aware: state.settings.aware, premium: state.settings.premium }); }
function pacing(S, t = T()) {
  const start = EVENT.history_start, end = EVENT.starts; const goal = S.targets.registrations;
  const frac = Math.max(0, Math.min(1, (t - start) / (end - start)));
  const expected = goal * frac; const ratio = expected > 0 ? S.actual.registrations / expected : null;
  let band;
  if (ratio == null) band = { k: 'none', label: 'Too early', icon: '…' };
  else if (ratio >= 1.05) band = { k: 'good', label: 'Ahead', icon: '▲', action: 'Bring stretch spend forward.' };
  else if (ratio >= 0.95) band = { k: 'good', label: 'On track', icon: '●', action: 'Hold the plan.' };
  else if (ratio >= 0.85) band = { k: 'warn', label: 'At risk', icon: '◆', action: 'Move money from paid social and creators to partnerships and referrals.' };
  else band = { k: 'bad', label: 'Off track', icon: '■', action: 'Drop the stretch, report against the base and hold unspent money until the next weekly read.' };
  return { expected, ratio, band, frac, goal, done: frac >= 1 };
}
function weekIndex(t) { return Math.floor((t - EVENT.history_start) / (7 * DAY)); }
function weeklySeries(t = T()) { // per week: new registrations, spend, identified (cumulative too)
  const nW = weekIndex(t) + 1; const w = Array.from({ length: nW }, (_, i) => ({ i, start: fmtD(EVENT.history_start + i * 7 * DAY), regs: 0, spend: 0, ident: 0, byCamp: {} }));
  for (const r of C.registrations) if (r.registered_at <= t && r.registered_at >= EVENT.history_start && C.isExternal(r.person_id)) { const x = w[weekIndex(r.registered_at)]; if (x) { x.regs++; x.byCamp[r.campaign_id] = (x.byCamp[r.campaign_id] || 0) + 1; } }
  for (const m of C.marketing) if (m.activity_date <= t && m.activity_date >= EVENT.history_start) { const x = w[weekIndex(m.activity_date)]; if (x) x.spend += m.marketing_spend_inr || 0; }
  for (const p of C.people) if (p.person_type === 'external' && p.first_seen_at != null && p.first_seen_at <= t && p.first_seen_at >= EVENT.history_start) { const x = w[weekIndex(p.first_seen_at)]; if (x) x.ident++; }
  let a = 0, b = 0, c = 0; for (const x of w) { a += x.regs; b += x.spend; c += x.ident; x.cumRegs = a; x.cumSpend = b; x.cumIdent = c; }
  return w;
}
function recentByCampaign(t = T()) { // last 7 days vs the 7 before
  const out = {}; for (const c of C.campaigns) out[c.campaign_id] = { name: c.campaign_name, now: 0, prev: 0, spendNow: 0, spendPrev: 0 };
  for (const r of C.registrations) { if (!C.isExternal(r.person_id) || !out[r.campaign_id]) continue; const age = t - r.registered_at; if (age < 0) continue; if (age < 7 * DAY) out[r.campaign_id].now++; else if (age < 14 * DAY) out[r.campaign_id].prev++; }
  for (const m of C.marketing) { if (!out[m.campaign_id]) continue; const age = t - m.activity_date; if (age < 0) continue; if (age < 7 * DAY) out[m.campaign_id].spendNow += m.marketing_spend_inr || 0; else if (age < 14 * DAY) out[m.campaign_id].spendPrev += m.marketing_spend_inr || 0; }
  return Object.entries(out).map(([id, v]) => ({ id, ...v, delta: v.now - v.prev }));
}

// ---------- chart helpers (SVG, with hover tooltips) ----------
const niceMax = (v, n = 4) => { const p = Math.pow(10, Math.floor(Math.log10(v / n))); for (const m of [1, 2, 2.5, 5, 10]) if (m * p * n >= v) return m * p * n; return v; };
const tipAttr = s => `data-tip="${esc(s)}"`;
function hbars(items, o = {}) {
  const w = o.w || 460, lw = o.lw ?? 140, rh = o.rh || 28, vw = o.vw || 80; const max = o.max || Math.max(...items.map(i => i.v || 0), 1);
  const h = items.length * rh + 4; let s = '';
  items.forEach((it, i) => {
    const y = i * rh + 2, bw = Math.max(2, (it.v || 0) / max * (w - lw - vw)), bh = Math.min(16, rh - 10);
    s += `<g ${tipAttr(it.tip || `${it.l}: ${it.t ?? num(it.v)}`)}><rect x="0" y="${y}" width="${w}" height="${rh}" fill="transparent"/><text x="${lw - 10}" y="${y + rh / 2 + 4}" class="lbl" text-anchor="end">${esc(it.l)}</text><rect class="bar" x="${lw}" y="${y + (rh - bh) / 2}" width="${bw}" height="${bh}" rx="4" fill="${it.c || COL.blue}"/><text x="${lw + bw + 7}" y="${y + rh / 2 + 4}" class="val">${esc(it.t ?? num(it.v))}</text></g>`;
  });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px" role="img" aria-label="${esc(o.label || 'bar chart')}">${s}</svg>`;
}
function pairedBars(items, o = {}) { // items: {l, a, b} two series
  const w = o.w || 520, lw = o.lw ?? 150, rh = o.rh || 34, vw = 60; const max = Math.max(...items.flatMap(i => [i.a, i.b]), 1);
  let s = ''; items.forEach((it, i) => {
    const y = i * rh + 2, wa = Math.max(2, it.a / max * (w - lw - vw)), wb = Math.max(2, it.b / max * (w - lw - vw));
    s += `<g ${tipAttr(`${it.l}\n${o.na}: ${num(it.a)}\n${o.nb}: ${num(it.b)}\nChange: ${it.b - it.a >= 0 ? '+' : ''}${num(it.b - it.a)}`)}><rect x="0" y="${y}" width="${w}" height="${rh}" fill="transparent"/><text x="${lw - 10}" y="${y + rh / 2 + 4}" class="lbl" text-anchor="end">${esc(it.l)}</text><rect x="${lw}" y="${y + 5}" width="${wa}" height="11" rx="3" fill="${COL.grey}"/><rect x="${lw}" y="${y + 18}" width="${wb}" height="11" rx="3" fill="${COL.blue}"/><text x="${lw + Math.max(wa, wb) + 7}" y="${y + 21}" class="val">${num(it.b)}</text></g>`;
  });
  return `<svg viewBox="0 0 ${w} ${items.length * rh + 4}" width="100%" style="max-width:${w}px" role="img">${s}</svg>` + `<div class="legend"><span><i style="background:${COL.grey}"></i>${esc(o.na)}</span><span><i style="background:${COL.blue}"></i>${esc(o.nb)}</span></div>`;
}
function lineChart(xs, series, o = {}) {
  const w = o.w || 470, h = o.h || 220, pl = 44, pr = 14, pt = 12, pb = 26;
  const maxY = niceMax(o.maxY || Math.max(...series.flatMap(s => s.v), 1) * 1.05);
  const n = xs.length, px = i => pl + (n <= 1 ? 0 : i / (n - 1)) * (w - pl - pr), py = v => pt + (h - pt - pb) * (1 - v / maxY);
  let s = '';
  for (let k = 0; k <= 4; k++) { const v = maxY * k / 4; s += `<line x1="${pl}" x2="${w - pr}" y1="${py(v)}" y2="${py(v)}" stroke="${COL.grid}"/><text x="${pl - 8}" y="${py(v) + 4}" class="ax" text-anchor="end">${short(v)}</text>`; }
  const step = Math.max(1, Math.ceil(n / 7)); xs.forEach((x, i) => { if (i % step === 0) s += `<text x="${px(i)}" y="${h - 7}" class="ax" text-anchor="middle">${esc(x)}</text>`; });
  for (const se of series) { s += `<polyline fill="none" stroke="${se.c}" stroke-width="2" stroke-linejoin="round" ${se.dash ? 'stroke-dasharray="6 5"' : ''} points="${se.v.map((v, i) => px(i) + ',' + py(v)).join(' ')}"/>`; if (se.end !== false) { const i = n - 1; s += `<circle cx="${px(i)}" cy="${py(se.v[i])}" r="4.5" fill="${se.c}" stroke="#fff" stroke-width="2"/>`; } }
  const cw = (w - pl - pr) / Math.max(n - 1, 1);
  xs.forEach((x, i) => { s += `<g class="col"><line x1="${px(i)}" x2="${px(i)}" y1="${pt}" y2="${h - pb}" stroke="${COL.navy}" stroke-opacity="0" class="cross"/><rect x="${px(i) - cw / 2}" y="${pt}" width="${cw}" height="${h - pt - pb}" fill="transparent" ${tipAttr(o.tip ? o.tip(i) : x + '\n' + series.map(se => `${se.name}: ${num(se.v[i])}`).join('\n'))}/></g>`; });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'line chart')}"><style>.col:hover .cross{stroke-opacity:.35}</style>${s}</svg>` + `<div class="legend">${series.map(se => `<span style="color:${se.c}"><i class="${se.dash ? 'dash' : ''}" style="background:${se.c}"></i><span style="color:var(--muted)">${esc(se.name)}</span></span>`).join('')}</div>`;
}
function vbars(xs, vals, o = {}) {
  const w = o.w || 470, h = o.h || 200, pl = 40, pb = 26, pt = 10; const max = niceMax(Math.max(...vals, 1) * 1.05, 3); const n = vals.length; const bw = (w - pl - 10) / n;
  let s = ''; for (let k = 0; k <= 3; k++) { const v = max * k / 3, y = pt + (h - pt - pb) * (1 - v / max); s += `<line x1="${pl}" x2="${w - 10}" y1="${y}" y2="${y}" stroke="${COL.grid}"/><text x="${pl - 6}" y="${y + 4}" class="ax" text-anchor="end">${short(v)}</text>`; }
  vals.forEach((v, i) => { const bh = (h - pt - pb) * v / max, x = pl + i * bw + 2, y = h - pb - bh; s += `<g ${tipAttr(o.tip ? o.tip(i) : `${xs[i]}: ${num(v)}`)}><rect x="${x - 1}" y="${pt}" width="${bw}" height="${h - pt - pb}" fill="transparent"/><rect class="bar" x="${x}" y="${y}" width="${Math.max(2, bw - 4)}" height="${Math.max(0, bh)}" rx="3" fill="${o.color ? o.color(i) : COL.blue}"/></g>`; if (i % Math.ceil(n / 8) === 0) s += `<text x="${x + bw / 2 - 2}" y="${h - 8}" class="ax" text-anchor="middle">${esc(xs[i])}</text>`; });
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${esc(o.label || 'bar chart')}">${s}</svg>`;
}
function spark(vals, c = COL.blue, w = 90, h = 28) {
  if (!vals.length) return ''; const max = Math.max(...vals, 1), n = vals.length;
  const pts = vals.map((v, i) => `${(n <= 1 ? w : i / (n - 1) * (w - 4) + 2).toFixed(1)},${(h - 3 - (h - 6) * v / max).toFixed(1)}`).join(' ');
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2" stroke-linejoin="round"/></svg>`;
}
function quadrant(cm, ev) {
  const w = 560, h = 300, pl = 52, pr = 16, pt = 16, pb = 40; const P = cm.portfolio;
  const pts = cm.campaigns.filter(m => (ev ? m.cost_per_attendee : m.cost_per_confirmed) != null);
  const xv = m => ev ? m.cost_per_attendee : m.cost_per_confirmed, yv = m => ev ? m.show_up : m.confirmed_rate;
  const maxX = Math.max(...pts.map(xv), P.avg_cost * 2.2) * 1.08, minY = Math.min(...pts.map(yv), P.avg_conversion) - 0.06, maxY = Math.min(1, Math.max(...pts.map(yv)) + 0.05);
  const px = v => pl + v / maxX * (w - pl - pr), py = v => pt + (h - pt - pb) * (1 - (v - minY) / (maxY - minY));
  const maxSpend = Math.max(...pts.map(m => m.spend), 1);
  let s = `<rect x="${pl}" y="${pt}" width="${px(P.avg_cost) - pl}" height="${py(P.avg_conversion) - pt}" fill="#E6F2EA" opacity=".7"/><rect x="${px(P.avg_cost * 2)}" y="${pt}" width="${w - pr - px(P.avg_cost * 2)}" height="${h - pb - pt}" fill="#F8E6E4" opacity=".7"/>`;
  s += `<text x="${pl + 8}" y="${pt + 16}" class="ax" style="fill:${COL.good};font-weight:700">SCALE: cheaper and converts better</text><text x="${w - pr - 8}" y="${pt + 16}" class="ax" text-anchor="end" style="fill:${COL.bad};font-weight:700">STOP: 2× average cost or more</text>`;
  s += `<line x1="${px(P.avg_cost)}" x2="${px(P.avg_cost)}" y1="${pt}" y2="${h - pb}" stroke="${COL.navy}" stroke-dasharray="4 4" stroke-opacity=".5"/><line x1="${pl}" x2="${w - pr}" y1="${py(P.avg_conversion)}" y2="${py(P.avg_conversion)}" stroke="${COL.navy}" stroke-dasharray="4 4" stroke-opacity=".5"/>`;
  s += `<text x="${px(P.avg_cost) + 4}" y="${h - pb - 6}" class="ax">average ${inr(P.avg_cost)}</text><text x="${w - pr}" y="${py(P.avg_conversion) - 5}" class="ax" text-anchor="end">average ${pct(P.avg_conversion)}</text>`;
  for (let k = 0; k <= 4; k++) { const v = maxX * k / 4; s += `<text x="${px(v)}" y="${h - pb + 16}" class="ax" text-anchor="middle">₹${Math.round(v)}</text>`; }
  for (let k = 0; k <= 4; k++) { const v = minY + (maxY - minY) * k / 4; s += `<text x="${pl - 8}" y="${py(v) + 4}" class="ax" text-anchor="end">${pct(v)}</text>`; }
  s += `<text x="${(pl + w - pr) / 2}" y="${h - 4}" class="ax" text-anchor="middle">${ev ? 'Cost per verified attendee' : 'Cost per confirmed registrant'} →</text>`;
  const placed = [];
  for (const m of [...pts].sort((a, b) => yv(b) - yv(a))) { const c = { Scale: COL.good, Stop: COL.bad, Change: COL.warn }[m.flag] || COL.grey; const r = 6 + 10 * Math.sqrt(m.spend / maxSpend); s += `<g ${tipAttr(`${m.campaign} · ${m.flag}\nSpend ${inr(m.spend)}\n${ev ? 'Cost per attendee' : 'Cost per confirmed'} ${inr(xv(m))}\n${ev ? 'Show-up' : 'Confirmed'} ${pct(yv(m))}`)}><circle cx="${px(xv(m))}" cy="${py(yv(m))}" r="${r}" fill="${c}" fill-opacity=".85" stroke="#fff" stroke-width="2"/><text x="${px(xv(m)) + r + 4}" y="${(() => { let y = py(yv(m)) + 4; const x = px(xv(m)); while (placed.some(p => Math.abs(p[1] - y) < 16 && Math.abs(p[0] - x) < 140)) y += 16; placed.push([x, y]); return y; })()}" class="lbl">${esc(m.campaign)}</text></g>`; }
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="Cost versus conversion by campaign">${s}</svg>`;
}
const statusPill = (k, label, icon) => `<span class="st ${k}">${icon ? esc(icon) + ' ' : ''}${esc(label)}</span>`;
const flagPill = f => statusPill({ Scale: 'good', Change: 'warn', Stop: 'bad' }[f] || 'none', f, { Scale: '▲', Change: '◆', Stop: '■', 'Too early': '…' }[f]);
const kStatus = v => v == null ? 'none' : v >= 0.95 ? 'good' : v >= 0.85 ? 'warn' : 'bad';

// ---------- MEASURE ----------
function vMeasure() {
  const S = snap(); const P = pacing(S); const W = weeklySeries(); const ev = S.event_started;
  const cm = campaignMetrics(C, S, T());
  let html = `<div class="pagehead"><div><h2>Measure: how are we doing?</h2><p>Targets against actuals, the full funnel and what we expect on the day, using only what was known on ${nice(asOfISO())}.</p></div><div>${statusPill('info', 'Targets: ' + S.target_version)}</div></div>`;
  // status banner
  const regTxt = P.done ? `Registrations finished at <b>${pct(S.actual.registrations / P.goal)}</b> of the ${num(P.goal)} goal.` : `We have <b>${num(S.actual.registrations)}</b> registrations against <b>${num(P.expected)}</b> expected by today on a straight-line pace to ${num(P.goal)}.`;
  html += `<div class="banner ${P.band.k === 'none' ? 'info' : P.band.k}"><div>${statusPill(P.band.k, P.band.label, P.band.icon)}</div><div class="txt">${regTxt}<div>${P.band.action ? 'Pacing rule: ' + esc(P.band.action) : ''} Bands: 105% or more ahead, 95–105% on track, 85–95% at risk, below 85% off track.</div></div><div class="big">${pct(P.ratio)}</div></div>`;
  // KPIs
  const vis = ev ? S.actual.visitors : S.forecast_visitors;
  const kpi = (lab, val, goal, ratio, sub, sp, c) => `<div class="card kpi"><div class="spark">${sp || ''}</div><div class="lab">${lab}</div><div class="val">${val}</div><div class="bar"><i style="width:${Math.min(100, (ratio || 0) * 100)}%;background:${c || COL.blue}"></i></div><div class="sub">${goal}</div><div class="sub">${sub || ''}</div></div>`;
  const col = r => ({ good: COL.good, warn: COL.warn, bad: COL.bad, none: COL.grey })[kStatus(r)];
  html += `<div class="grid g4">
   ${kpi('Identified people', num(S.actual.identified), `${pct(S.attainment.identified)} of ${num(S.targets.identified)} goal`, S.attainment.identified, `+${num(W.at(-1)?.ident || 0)} this week`, spark(W.map(x => x.cumIdent)), col(S.attainment.identified))}
   ${kpi('Registrations', num(S.actual.registrations), `${pct(S.attainment.registrations)} of ${num(S.targets.registrations)} goal`, S.attainment.registrations, `${num(S.actual.confirmed)} confirmed (${pct(S.rates.confirmed_share)})`, spark(W.map(x => x.cumRegs)), col(S.attainment.registrations))}
   ${kpi(ev ? 'Unique visitors (actual)' : 'Visitors (forecast)', num(vis), `${pct(vis / S.targets.visitors)} of ${num(S.targets.visitors)} goal`, vis / S.targets.visitors, ev ? `${num(S.actual.walk_ins)} walk-ins` : `confirmed × ${pct(state.settings.showRate)} show-up + walk-ins`, '', col(vis / S.targets.visitors))}
   ${kpi('Marketing spend', inr(S.actual.spend), `${pct(S.attainment.budget_used)} of ${inr(S.targets.budget)} budget`, S.attainment.budget_used, `${inr(S.actual.spend / Math.max(1, ev ? S.actual.visitors : S.actual.confirmed))} per ${ev ? 'visitor' : 'confirmed registrant'}`, spark(W.map(x => x.cumSpend), COL.navy), COL.navy)}
  </div>`;
  // funnel
  const mk = C.marketing.filter(m => m.activity_date <= T());
  const reach = mk.reduce((a, m) => a + (m.reported_reach || 0), 0), sess = mk.reduce((a, m) => a + (m.landing_page_sessions || 0), 0);
  const leads = cm.campaigns.reduce((a, m) => a + m.leads, 0);
  const steps = [['Reach events', reach, 'not unique people'], ['Page visits', sess, 'event page sessions'], ['Leads', leads, 'identified people'], ['Registered', S.actual.registrations, 'external only'], ['Confirmed', S.actual.confirmed, 'status on this date']];
  if (ev) steps.push(['Attended', S.actual.registered_attended, 'registrants at the gate'], ['Visitors', S.actual.visitors, `incl. ${num(S.actual.walk_ins)} walk-ins`]);
  else steps.push(['Forecast visitors', S.forecast_visitors, 'expected at the fest']);
  const losses = [[2, leads - S.actual.registrations], [3, S.actual.registrations - S.actual.confirmed]]; if (ev) losses.push([4, S.actual.confirmed - S.actual.registered_attended]);
  const worst = losses.sort((a, b) => b[1] - a[1])[0][0];
  html += `<div class="card" style="margin-bottom:14px"><h3>Growth funnel</h3><div class="q">From exposure to the gate. Red arrow = where we lose the most people.</div><div class="funnel">${steps.map(([l, v, c], i) => { const isLast = i === steps.length - 1; const lab = isLast ? (ev ? `+${num(S.actual.walk_ins)}` : `×${pct(state.settings.showRate)}`) : i ? pct(v / steps[i - 1][1], i <= 2 ? 1 : 0) : ''; const arrow = i ? `<div class="farrow ${i - 1 === worst ? 'low' : ''}"><b>${lab}</b>${isLast ? (ev ? 'walk-ins' : 'show-up') : '→'}</div>` : ''; return arrow + `<div class="fstep ${i === steps.length - 1 ? 'dark' : ''}" ${tipAttr(`${l}: ${num(v)}\n${c}`)}><div class="fl">${esc(l)}</div><div class="fv">${v >= 100000 ? short(v) : num(v)}</div><div class="fc">${esc(c)}</div></div>`; }).join('')}</div></div>`;
  // pacing + weekly
  const xs = W.map(x => niceShort(x.start)); const goal = S.targets.registrations; const span = EVENT.starts - EVENT.history_start;
  const pace = W.map(x => Math.min(goal, goal * Math.max(0, Math.min(T(), parseT(x.start) + 7 * DAY) - EVENT.history_start) / span));
  html += `<div class="grid g2"><div class="card"><h3>Registrations against the pace needed</h3><div class="q">Cumulative registrations each week. Hover for the gap.</div>${lineChart(xs, [{ name: 'Registrations', c: COL.blue, v: W.map(x => x.cumRegs) }, { name: `Pace to ${num(goal)}`, c: COL.bad, dash: true, end: false, v: pace }], { label: 'Pacing', maxY: Math.max(goal, S.actual.registrations) * 1.08, tip: i => `Week of ${niceShort(W[i].start)}\nRegistrations: ${num(W[i].cumRegs)}\nPace needed: ${num(pace[i])}\nGap: ${num(W[i].cumRegs - pace[i])}` })}</div>
  <div class="card"><h3>New registrations per week</h3><div class="q">Is momentum building or fading?</div>${vbars(xs, W.map(x => x.regs), { label: 'Weekly registrations', tip: i => `Week of ${niceShort(W[i].start)}\n${num(W[i].regs)} new registrations\n${inr(W[i].spend)} spent`, color: i => i === W.length - 1 ? COL.navy : COL.sky })}<div class="foot">Darkest bar = the current, possibly partial, week.</div></div></div>`;
  // spend + status
  const camps = cm.campaigns.slice().sort((a, b) => b.spend - a.spend);
  const sm = S.status_mix; const order = [['confirmed', COL.good], ['interested', COL.sky], ['waitlisted', COL.warn], ['cancelled', COL.bad]];
  const totR = Object.values(sm).reduce((a, b) => a + b, 0) || 1; let x0 = 0;
  const stack = order.map(([k, c]) => { const v = sm[k] || 0, wv = v / totR * 100; const seg = `<rect x="${x0}%" y="0" width="${Math.max(0, wv - 0.3)}%" height="26" rx="4" fill="${c}" ${tipAttr(`${k}: ${num(v)} (${pct(v / totR)})`)}/>`; x0 += wv; return seg; }).join('');
  html += `<div class="grid g2"><div class="card"><h3>Where the budget went</h3><div class="q">Spend by campaign, share of total in brackets.</div>${hbars(camps.map(m => ({ l: m.campaign, v: m.spend, t: `${inr(m.spend)} (${pct(m.spend / Math.max(1, S.actual.spend))})`, c: COL.navy })), { w: 480, lw: 165, vw: 120, label: 'Spend by campaign' })}</div>
  <div class="card"><h3>Registration status today</h3><div class="q">Latest status of every registration on this date.</div><svg width="100%" height="26" role="img" aria-label="Status mix">${stack}</svg><div class="legend">${order.map(([k, c]) => `<span><i style="background:${c}"></i>${k} <b style="color:var(--navy)">${num(sm[k] || 0)}</b></span>`).join('')}</div>
  <div class="note" style="margin:14px 0 0">${(sm.cancelled || 0) + (sm.waitlisted || 0) > 0 ? `<b>${num((sm.cancelled || 0) + (sm.waitlisted || 0))}</b> registrants are cancelled or waitlisted. ` : ''}${ev ? `<b>${num(S.actual.confirmed - S.actual.registered_attended)}</b> confirmed registrants did not come.` : `If ${pct(state.settings.showRate)} of the <b>${num(S.actual.confirmed)}</b> confirmed show up (the 2025 rate), about <b>${num(S.actual.confirmed * state.settings.showRate)}</b> registrants will attend.`}</div></div></div>`;
  return html;
}

// ---------- DIAGNOSE ----------
function vDiagnose() {
  const S = snap(); const ev = S.event_started; const R = campaignMetrics(C, S, T()); const W = weeklySeries(); const rec = recentByCampaign();
  let html = `<div class="pagehead"><div><h2>Diagnose: what is working and what isn't?</h2><p>Each campaign gets a decision from fixed rules, its weakest funnel step and its recent trend.</p></div></div>`;
  html += `<div class="note"><b>Rules.</b> ▲ Scale if cost is at or below the average (${inr(R.portfolio.avg_cost)} ${esc(R.portfolio.cost_basis)}) and ${ev ? 'show-up' : 'confirmed rate'} is at or above the average (${pct(R.portfolio.avg_conversion)}). ■ Stop if cost is 2× the average or more, or opt-outs reach 8%. ◆ Change otherwise. Under 20 registrations is too early to judge.</div>`;
  const order = { Stop: 0, Change: 1, Scale: 2, 'Too early': 3 };
  html += `<div class="ccards" style="margin-bottom:14px">${[...R.campaigns].sort((a, b) => order[a.flag] - order[b.flag] || b.spend - a.spend).map(m => { const r = rec.find(x => x.id === m.campaign_id) || {}; const series = W.map(x => x.byCamp[m.campaign_id] || 0); const cost = ev ? m.cost_per_attendee : m.cost_per_confirmed; return `<div class="cc ${esc(m.flag)}"><div class="h"><div><b>${esc(m.campaign)}</b><span class="sub">${esc(m.owner)} · ${inr(m.spend)} spent</span></div>${flagPill(m.flag)}</div>
    <div class="m"><div><b>${inr(cost)}</b><span>per ${ev ? 'attendee' : 'confirmed'}</span></div><div><b>${pct(ev ? m.show_up : m.confirmed_rate)}</b><span>${ev ? 'show-up' : 'confirmed'}</span></div><div><b>${pct(m.opt_out_rate, 1)}</b><span>opt-outs</span></div></div>
    <div class="why">${esc(m.flag_reason.replace(/;/g, ','))}.</div><div class="bn">Weakest step: ${esc(m.bottleneck)}</div>
    <div class="tr"><span>Registrations per week ${spark(series, { Scale: COL.good, Stop: COL.bad, Change: COL.warn }[m.flag] || COL.grey, 80, 22)}</span><span>Last 7 days: <b>${num(r.now)}</b> <span class="${r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : ''}">${r.delta > 0 ? '▲' : r.delta < 0 ? '▼' : ''}${r.delta ? Math.abs(r.delta) : '='}</span></span></div></div>`; }).join('')}</div>`;
  html += `<div class="grid g21"><div class="card"><h3>Cost against conversion</h3><div class="q">Bubble size = spend. Top-left is where to put more money.</div>${quadrant(R, ev)}</div>
  <div class="card"><h3>What changed in the last 7 days</h3><div class="q">New registrations by campaign, compared with the 7 days before.</div><table class="tb"><tr><th>Campaign</th><th class="n">Last 7 days</th><th class="n">Before</th><th class="n">Change</th></tr>${rec.sort((a, b) => a.delta - b.delta).map(r => `<tr><td>${esc(r.name)}</td><td class="n">${num(r.now)}</td><td class="n">${num(r.prev)}</td><td class="n ${r.delta > 0 ? 'up' : r.delta < 0 ? 'down' : ''}">${r.delta > 0 ? '▲ +' : r.delta < 0 ? '▼ ' : ''}${r.delta}</td></tr>`).join('')}</table><div class="foot">${(() => { const t = rec.reduce((a, r) => a + r.delta, 0); const big = [...rec].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta))[0]; return `Overall ${t >= 0 ? 'up' : 'down'} ${Math.abs(t)} registrations week on week. Biggest mover: <b>${esc(big.name)}</b> (${big.delta >= 0 ? '+' : ''}${big.delta}).`; })()}</div></div></div>`;
  // losses
  const starters = new Set(C.interactions.filter(i => i.event_type === 'registration_start' && i.occurred_at <= T() && C.isExternal(i.person_id)).map(i => i.person_id));
  const regP = new Set(S._regs.map(r => r.person_id)); const abandoned = [...starters].filter(p => !regP.has(p)).length;
  const loss = [{ l: 'Started the form, never finished', v: abandoned, c: COL.warn }, { l: 'Cancelled', v: S.status_mix.cancelled || 0, c: COL.bad }, { l: 'Waitlisted', v: S.status_mix.waitlisted || 0, c: COL.warn }, { l: 'Still only "interested"', v: S.status_mix.interested || 0, c: COL.sky }];
  if (ev) loss.unshift({ l: 'Confirmed but did not come', v: S.actual.confirmed - S.actual.registered_attended, c: COL.bad });
  html += `<div class="grid g2"><div class="card"><h3>Where people drop out</h3><div class="q">The biggest leaks after someone shows interest.</div>${hbars(loss.sort((a, b) => b.v - a.v), { w: 560, lw: 210, label: 'Losses' })}</div>
  <div class="card"><h3>Opt-outs by campaign</h3><div class="q">Red = at or above the 8% stop threshold.</div>${hbars(R.campaigns.map(m => ({ l: m.campaign, v: m.opt_outs, t: `${m.opt_outs} (${pct(m.opt_out_rate, 1)})`, c: m.opt_out_rate >= 0.08 ? COL.bad : COL.sky })).sort((a, b) => b.v - a.v), { w: 480, lw: 165, vw: 90, label: 'Opt-outs' })}</div></div>`;
  if (ev) {
    const byDay = {}; for (const k of S._validCk) { const d = fmtD(k.occurred_at), h = Math.floor((k.occurred_at % DAY) / 60); (byDay[d] = byDay[d] || {})[h] = ((byDay[d] || {})[h] || 0) + 1; }
    html += `<div class="grid g2">${Object.entries(byDay).map(([d, hrs]) => { const hs = Object.keys(hrs).map(Number).sort((a, b) => a - b); const xs = []; const vs = []; for (let h = hs[0]; h <= hs.at(-1); h++) { xs.push(h + ':00'); vs.push(hrs[h] || 0); } return `<div class="card"><h3>Gate entries by hour · ${esc(nice(d))}</h3><div class="q">Verified external scans. Dark = 300 or more an hour, the load one lane can take.</div>${vbars(xs, vs, { h: 180, color: i => vs[i] >= 300 ? COL.navy : COL.sky, tip: i => `${xs[i]}: ${num(vs[i])} scans` })}</div>`; }).join('')}</div>`;
  }
  const dq = dataQuality(C, T());
  const cols = [['Campaign', m => `<b>${esc(m.campaign)}</b>`], ['Spend', m => inr(m.spend), 1], ['Reach', m => num(m.reach_events), 1], ['Leads', m => num(m.leads), 1], ['Regs', m => num(m.registrations), 1], ['Confirmed', m => num(m.confirmed), 1], ...(ev ? [['Attended', m => num(m.attended), 1]] : []), ['Lead→reg', m => pct(m.lead_to_reg), 1], [ev ? 'Show-up' : 'Confirmed %', m => pct(ev ? m.show_up : m.confirmed_rate), 1], ['₹ / reg', m => inr(m.cost_per_reg), 1], [ev ? '₹ / attendee' : '₹ / confirmed', m => inr(ev ? m.cost_per_attendee : m.cost_per_confirmed), 1], ['Leads / 1k reach', m => (m.leads_per_1k_reach || 0).toFixed(2), 1], ['Decision', m => flagPill(m.flag)]];
  html += `<div class="card"><details class="more"><summary>Full campaign metrics table</summary><div class="scroll"><table class="tb"><tr>${cols.map(c => `<th class="${c[2] ? 'n' : ''}">${c[0]}</th>`).join('')}</tr>${R.campaigns.map(m => `<tr>${cols.map(c => `<td class="${c[2] ? 'n' : ''}">${c[1](m)}</td>`).join('')}</tr>`).join('')}</table></div></details>
  <details class="more"><summary>Data quality: what was excluded and why</summary><table class="tb"><tr><td>Duplicate rows removed (same ID)</td><td>${esc(Object.entries(dq.duplicates_removed).filter(([, v]) => v).map(([k, v]) => `${SCHEMA[k].label}: ${v}`).join(', ') || 'none')}</td></tr><tr><td>People by type</td><td>${esc(Object.entries(dq.people_by_type).map(([k, v]) => `${k}: ${v}`).join(', '))} (only external count)</td></tr><tr><td>Check-in scans excluded</td><td>${num(dq.checkin_scans_excluded_non_external)} not external, ${num(dq.checkin_scans_excluded_not_admitted_verified)} not admitted and verified</td></tr><tr><td>Registrations excluded</td><td>${num(dq.registrations_excluded_non_external)} from internal, staff or test people</td></tr><tr><td>Vendor credits (negative spend)</td><td>${num(dq.negative_spend_rows)} rows, ${inr(dq.negative_spend_total)}, kept so spend is net</td></tr><tr><td>Email correlation trap</td><td>Emails went only to people who had not registered, so show-up of emailed people is not evidence that email works.</td></tr></table></details></div>`;
  return html;
}

// ---------- DECIDE ----------
function vDecide() {
  const S = snap(); const Pc = pacing(S); const R = campaignMetrics(C, S, T()); const ev = S.event_started;
  let html = `<div class="pagehead"><div><h2>Decide: where should the money go?</h2><p>Today's pacing status and campaign decisions, and the 2026 Chennai plan that every change recomputes.</p></div></div>`;
  const bands = [['105% or more', 'Ahead', 'Bring stretch spend forward', 'good'], ['95–105%', 'On track', 'Hold the plan', 'good'], ['85–95%', 'At risk', 'Move money from paid social and creators to partnerships and referrals', 'warn'], ['Below 85%', 'Off track', 'Drop the stretch, report against the base and hold unspent money until the next weekly read', 'bad']];
  const stop = R.campaigns.filter(m => m.flag === 'Stop'), scale = R.campaigns.filter(m => m.flag === 'Scale').sort((a, b) => (ev ? a.cost_per_attendee - b.cost_per_attendee : a.cost_per_confirmed - b.cost_per_confirmed));
  html += `<div class="grid g2"><div class="card"><h3>Pacing rule <span class="sub">(our rule, not a data finding)</span></h3><div class="q">On ${nice(asOfISO())} registrations are at <b>${pct(Pc.ratio)}</b> of plan, so the highlighted row applies.</div><div class="rule"><div class="hd">Registrations vs plan</div><div class="hd">Status</div><div class="hd">Action</div>${bands.map(b => { const cur = b[1] === Pc.band.label; return `<div class="${cur ? 'cur' : ''}">${b[0]}</div><div class="${cur ? 'cur' : ''}">${statusPill(b[3], b[1])}</div><div class="${cur ? 'cur' : ''}">${esc(b[2])}</div>`; }).join('')}</div><div class="foot">Retargeting also stops at any time if it costs more than ₹200 per attendee or opt-outs pass 5%.</div></div>
  <div class="card"><h3>Recommended money moves today</h3><div class="q">From the campaign decisions in Diagnose.</div>
   <div class="note" style="background:#F8E6E4"><b>■ Take money from:</b> ${stop.length ? stop.map(m => `${esc(m.campaign)} (${esc(m.flag_reason.replace(/;/g, ','))})`).join('; ') : 'nothing is at the stop threshold'}.</div>
   <div class="note" style="background:#E6F2EA"><b>▲ Give it to:</b> ${scale.length ? scale.slice(0, 3).map(m => `${esc(m.campaign)} (${inr(ev ? m.cost_per_attendee : m.cost_per_confirmed)} per ${ev ? 'attendee' : 'confirmed'})`).join(', ') : 'no campaign meets the scale rule yet'}.</div>
   <div class="foot">Ask the AI analyst to test a shift on the 2026 plan, then confirm it to save.</div></div></div>`;
  if (!state.plan.length) return html + `<div class="card empty"><h3>No 2026 campaigns yet</h3><p>Load the Chennai plan from the strategy deck (₹10L across 9 campaigns).</p><button class="btn" data-act="seed">Load default 2026 plan</button></div>`;
  const P = plan(); const a = state.settings.aware; const over = P.total_budget > P.budget_cap;
  html += `<h3 style="margin:18px 0 10px;color:var(--navy)">2026 Chennai plan · ₹10L · recomputed live</h3><div class="grid g4">
   <div class="card kpi"><div class="lab">Budget planned</div><div class="val">${inr(P.total_budget)}</div><div class="sub">${over ? '<span class="down">over</span> the' : 'within the'} ${inr(P.budget_cap)} cap</div></div>
   <div class="card kpi"><div class="lab">Visitors with the five bets</div><div class="val">${num(P.with_levers.visitors)}</div><div class="sub">${inr(P.cost_per_visitor)} per visitor</div></div>
   <div class="card kpi"><div class="lab">Same money, no bets</div><div class="val">${num(P.without_levers.visitors)}</div><div class="sub">bets add <b class="up">+${num(P.with_levers.visitors - P.without_levers.visitors)}</b></div></div>
   <div class="card kpi"><div class="lab">Venue must hold</div><div class="val">${num(P.capacity.ground_capacity_needed)}</div><div class="sub">${P.capacity.entry_lanes} entry lanes · ${num(P.capacity.registrations_per_week)} registrations a week</div></div></div>`;
  const wo = Object.fromEntries(P.without_levers.channels.map(c => [c.channel, c.attendees]));
  html += `<div class="grid g21"><div class="card"><h3>Attendees by channel</h3><div class="q">Same budget without the bets, against with the bets. Hover for the change.</div>${pairedBars(P.with_levers.channels.map(c => ({ l: c.channel, a: wo[c.channel] || 0, b: c.attendees })).sort((x, y) => y.b - x.b), { na: 'Without bets', nb: 'With bets' })}<div class="foot">Plus ${num(P.with_levers.walk_ins)} walk-ins. The show-up programme and walk-in push buy no reach, so they lift show-up and walk-ins instead of appearing as channels.</div></div>
  <div class="card"><h3>Test the assumptions</h3><div class="q">Drag to see how sensitive the plan is. Saved for everyone.</div>
   ${[['engineering', 'Aware share · engineering colleges'], ['universities', 'Aware share · large universities'], ['arts', 'Aware share · arts and science']].map(([k, l]) => `<div class="sl"><label>${l}<b id="lv-${k}">${pct(a[k])}</b></label><input type="range" min="0.1" max="0.9" step="0.01" data-aware="${k}" value="${a[k]}"></div>`).join('')}
   <div class="sl"><label>Reach cost premium vs 2025<b id="lv-premium">+${pct(state.settings.premium)}</b></label><input type="range" min="0" max="0.6" step="0.01" data-set="premium" value="${state.settings.premium}"></div>
   <div class="sl"><label>Show-up of confirmed (forecasts)<b id="lv-showRate">${pct(state.settings.showRate)}</b></label><input type="range" min="0.5" max="0.95" step="0.01" data-set="showRate" value="${state.settings.showRate}"><div class="sub">2025 calibration: 1,925 of 2,500 confirmed attended (77%)</div></div>
   <div class="foot">Bets switched on: ${Object.entries(P.levers_active).map(([k, v]) => `${v ? '✅' : '⛔'} ${esc({ group_pass: 'group passes', referral_loop: 'referral loop', ambassador_pay: 'ambassador pay', retargeting: 'retargeting', showup: 'show-up programme', walkin: 'walk-in push' }[k])}`).join(' · ')}</div></div></div>`;
  html += `<div class="card"><details class="more"><summary>Channel projection table</summary><div class="scroll"><table class="tb"><tr><th>Channel</th><th class="n">Spend</th><th class="n">₹ per 1k reach</th><th class="n">Reach</th><th class="n">Leads</th><th class="n">Lead→reg</th><th class="n">Regs</th><th class="n">Show-up</th><th class="n">Attendees</th></tr>${P.with_levers.channels.map(c => `<tr><td>${esc(c.channel)}</td><td class="n">${inr(c.spend)}</td><td class="n">${inr(c.cost_per_1k_reach)}</td><td class="n">${num(c.reach)}</td><td class="n">${num(c.leads)}</td><td class="n">${pct(c.lead_to_reg)}</td><td class="n">${num(c.registrations)}</td><td class="n">${pct(c.show_up)}</td><td class="n">${num(c.attendees)}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="n">${inr(P.with_levers.channels.reduce((s, c) => s + c.spend, 0))}</td><td></td><td class="n">${num(P.with_levers.reach)}</td><td class="n">${num(P.with_levers.leads)}</td><td></td><td class="n">${num(P.with_levers.registrations)}</td><td></td><td class="n">${num(P.with_levers.campaign_attendees)} + ${num(P.with_levers.walk_ins)} walk-ins</td></tr></table></div><div class="foot">Aware pool ${num(P.with_levers.pool)} · ${P.with_levers.exposures_per_aware.toFixed(1)} exposures each · ${pct(P.with_levers.capture, 1)} become leads. Each channel keeps its own 2025 rates.</div></details></div>`;
  return html;
}

// ---------- EXECUTE ----------
function vExecute() {
  const today = new Date().toISOString().slice(0, 10);
  let html = `<div class="pagehead"><div><h2>Execute: who does what, by when?</h2><p>Edit 2026 campaigns and tasks here. Every change saves straight away and updates the plan in Decide.</p></div></div>`;
  if (!state.plan.length) html += `<div class="card empty"><p>No 2026 campaigns yet.</p><button class="btn" data-act="seed">Load default 2026 plan</button></div>`;
  else {
    const tot = state.plan.filter(c => c.status !== 'Stopped').reduce((s, c) => s + Number(c.budget || 0), 0);
    html += `<div class="card" style="margin-bottom:14px"><h3>2026 campaigns</h3><div class="q">Active budget <b>${inr(tot)}</b> of ₹10,00,000 ${tot > 1000000 ? '<span class="down">· over budget</span>' : ''}. Setting a campaign to Stopped switches its bet off in the plan.</div><div class="scroll"><table class="tb ed"><tr><th>Campaign</th><th>Channel</th><th>Bet</th><th>Owner</th><th>Budget (₹)</th><th>Weeks</th><th>Status</th><th></th></tr>${[...state.plan].sort((a, b) => (a.bet || 9) - (b.bet || 9)).map(c => `<tr data-id="${esc(c.id)}"><td style="min-width:230px"><input data-f="name" value="${esc(c.name)}"></td><td><select data-f="channel">${CHANNELS.map(x => `<option${x === c.channel ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></td><td>${c.bet ? `<span class="tag">Bet ${esc(c.bet)}</span>` : '<span class="sub">—</span>'}${(c.levers || []).map(l => `<div class="sub">${esc(LEVERS[l] || l)}</div>`).join('')}</td><td><input data-f="owner" value="${esc(c.owner)}"></td><td><input type="number" data-f="budget" value="${esc(c.budget)}" step="5000" min="0"></td><td style="white-space:nowrap"><input type="number" data-f="start_week" value="${esc(c.start_week)}" min="1" max="12" class="sm"> – <input type="number" data-f="end_week" value="${esc(c.end_week)}" min="1" max="12" class="sm"></td><td><select data-f="status">${['Planned', 'Active', 'Paused', 'Stopped'].map(x => `<option${x === c.status ? ' selected' : ''}>${x}</option>`).join('')}</select></td><td><button class="x" data-act="delcamp" title="Delete campaign">✕</button></td></tr>`).join('')}</table></div><button class="btn ghost sm" data-act="addcamp" style="margin-top:8px">+ Add campaign</button></div>`;
  }
  const tasks = [...state.tasks].sort((a, b) => String(a.due || '9').localeCompare(String(b.due || '9')));
  const late = t => t.status !== 'Done' && t.due && t.due < today;
  html += `<div class="card"><h3>Tasks and action items</h3><div class="q">${tasks.filter(t => t.status !== 'Done').length} open · <span class="${tasks.some(late) ? 'down' : ''}">${tasks.filter(late).length} overdue</span>. Tasks the AI proposes appear here once you confirm them.</div>
  <form id="taskform" class="inline"><input name="title" placeholder="What needs doing?" required style="flex:2;min-width:200px"><input name="owner" placeholder="Owner" required><input name="due" type="date" required><select name="campaign"><option value="">Campaign (optional)</option>${state.plan.map(c => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('')}</select><button class="btn">Add task</button></form>
  <div class="kanban">${['To do', 'In progress', 'Blocked', 'Done'].map(col => { const ts = tasks.filter(t => (t.status || 'To do') === col); return `<div class="kcol"><h4>${col}<span>${ts.length}</span></h4>${ts.map(t => `<div class="task ${late(t) ? 'late' : ''}" data-tid="${esc(t.id)}"><div class="tt">${esc(t.title)}</div><div class="meta">${esc(t.owner)} · due ${t.due ? niceShort(t.due) : '—'}${late(t) ? ' · <b class="down">overdue</b>' : ''}${t.campaign ? `<br>${esc(state.plan.find(c => c.id === t.campaign)?.name || t.campaign)}` : ''}${t.source === 'ai' ? ' <span class="tag">✦ AI, confirmed</span>' : ''}</div>${t.reason ? `<div class="sub" style="margin-bottom:6px">${esc(t.reason)}</div>` : ''}<div class="row"><select data-t="status">${['To do', 'In progress', 'Blocked', 'Done'].map(x => `<option${x === (t.status || 'To do') ? ' selected' : ''}>${x}</option>`).join('')}</select><input type="date" data-t="due" value="${esc(t.due)}" style="font-size:12px;border:1px solid var(--line);border-radius:6px;padding:2px 4px;width:118px;min-width:0"><button class="x" data-act="deltask" title="Delete task">✕</button></div></div>`).join('') || '<div class="sub">Nothing here.</div>'}</div>`; }).join('')}</div></div>`;
  return html;
}

// ---------- DATA ----------
function vData() {
  const s = SCHEMA[state.dataTable]; const q = state.dataSearch.trim().toLowerCase();
  const rows = C[state.dataTable].filter(r => !q || s.fields.some(([f]) => String(r[f] ?? '').toLowerCase().includes(q)));
  let html = `<div class="pagehead"><div><h2>Data: the 2025 campaign records</h2><p>Change a value, add or delete a row. Measure, Diagnose, Decide and the AI all recompute from the edited data. Originals are kept, and every edit can be undone.</p></div></div>`;
  html += `<div class="card" style="margin-bottom:14px"><div class="inline"><select id="dtable">${Object.entries(SCHEMA).map(([k, v]) => `<option value="${k}"${k === state.dataTable ? ' selected' : ''}>${esc(v.label)} (${C[k].length})</option>`).join('')}</select><input id="dsearch" placeholder="Search any field, e.g. C02 or R0001" value="${esc(state.dataSearch)}" style="flex:1;min-width:220px"><button class="btn ghost sm" data-act="addrow">+ Add row</button><span class="sub">${num(rows.length)} rows match · showing 40</span></div>`;
  if (state.editing) { const e = state.editing; html += `<form id="rowform" class="rowform"><b>${e.isNew ? 'New row' : 'Edit ' + esc(e.id)}</b> <span class="sub">${esc(s.label)} · times as YYYY-MM-DD HH:MM</span><div class="form" style="margin-top:8px">${s.fields.map(([f, t]) => `<label>${esc(f)}<input name="${esc(f)}" value="${esc(t === 't' ? fmtT(e.row[f]) : e.row[f] ?? '')}" ${t === 'n' ? 'inputmode="decimal"' : ''}></label>`).join('')}</div><button class="btn">Save</button> <button type="button" class="btn ghost" data-act="cancelrow">Cancel</button>${e.isNew ? '' : ' <button type="button" class="btn danger" data-act="delrow">Delete row</button>'}</form>`; }
  html += `<div class="scroll"><table class="tb"><tr>${s.fields.map(([f]) => `<th>${esc(f)}</th>`).join('')}<th></th></tr>${rows.slice(0, 40).map(r => `<tr>${s.fields.map(([f, t]) => `<td>${esc(t === 't' ? fmtT(r[f]) : r[f])}</td>`).join('')}<td><button class="x" data-act="editrow" data-id="${esc(r[s.id])}">Edit</button></td></tr>`).join('')}</table></div></div>`;
  const ed = [...state.edits].sort((a, b) => (b.at || 0) - (a.at || 0));
  html += `<div class="card"><h3>Your edits <span class="sub">${ed.length}</span></h3><table class="tb"><tr><th>When</th><th>Table</th><th>Row</th><th>Change</th><th></th></tr>${ed.map(e => `<tr><td>${esc(new Date(e.at).toLocaleString())}</td><td>${esc(SCHEMA[e.table]?.label)}</td><td>${esc(e.rid)}</td><td>${esc(e.op === 'delete' ? 'deleted' : Object.entries(e.row || {}).map(([k, v]) => `${k} = ${SCHEMA[e.table].fields.find(f => f[0] === k)?.[1] === 't' ? fmtT(v) : v}`).join(', '))}</td><td><button class="x" data-act="undoedit" data-id="${esc(e.id)}">Undo</button></td></tr>`).join('') || '<tr><td colspan="5" class="sub">No edits: everything shows the original 2025 data.</td></tr>'}</table>${ed.length ? '<button class="btn danger sm" data-act="resetedits" style="margin-top:8px">Undo all edits</button>' : ''}</div>`;
  return html;
}

// ---------- AI analyst ----------
let AI_ON = false;
const SYS = () => `You are the AI growth analyst inside "Growth Center", the command centre for a college festival's attendee-growth campaign.
Data: CampusFest 2025 (fictional, INR, Asia/Kolkata), campaign history ${fmtD(EVENT.history_start)} to ${fmtD(EVENT.history_end)}, fest ${fmtT(EVENT.starts)} to ${fmtT(EVENT.ends)}. There is also a 2026 plan for a Chennai fest with a ₹10L budget (plan tools).
The dashboard is viewing the campaign as of ${asOfISO()}. Use that date unless the user names another.

HOW TO WORK
- Start with get_briefing: one call that returns targets, actuals, rates, pacing, every campaign's metrics and decision, and the last-7-days change. Only call other tools if the briefing does not contain what you need.
- Every number must come from a tool result. Never invent or estimate data. When you compute something, show it in one plain line, e.g. "2,200 − 2,050 = 150 short".
- Answer only the latest user message. If it is a greeting or small talk, reply in one short sentence and offer the four things you can do. Do not repeat earlier answers.
- If the data cannot answer (colleges, demographics, revenue, unique reach, reasons people did not come, causal impact without a control group), say so in the first sentence and name the data that would be needed.
- To create a task or change a 2026 budget, call propose_task or propose_budget_change. That only shows a Confirm card; never say it is done until the user confirms.

DEFINITIONS (do not mix the bases)
- Visitor = distinct external person with an admitted AND verified check-in. Walk-in = visitor with no registration.
- Registrant show-up = registrants who attended ÷ all registrations (2025 final: 1,925 ÷ 2,800 = 68.8%).
- Confirmed show-up = registrants who attended ÷ confirmed registrations (2025: 1,925 ÷ 2,500 = 77.0%). The 77% forecast assumption uses THIS base, so never compare it with 68.8%.
- Pre-event forecast = confirmed × 77% ÷ (1 − walk-in share). Lead = identified external person first touched by a campaign. Reach events are daily reported reach, not unique people. Spend is net of vendor credits. Targets = version in effect on the date (launch plan, revised on 15 Mar).
- Campaign decision rule: Scale if cost ≤ portfolio average and conversion ≥ average; Stop if cost ≥ 2× average or opt-outs ≥ 8%; otherwise Change. Pacing bands (team rule): ≥105% ahead, 95–105% on track, 85–95% at risk, <85% off track.

ANSWER FORMAT
- First line: the direct answer in one sentence with the key number.
- Then at most 6 short bullets under the bold labels **Evidence**, **Assumption** (only if you assume something) and **What to do**.
- Plain text only: use "-" bullets and **bold**. No headings (#), no tables, no LaTeX or $ signs. ₹ with Indian grouping, percentages to 1 decimal.
- Keep it under 170 words unless the user asks for detail.`;
function briefing(as_of) {
  const t = as_of ? dayEnd(as_of) : T(); const S = snapshot(C, t, { event: EVENT, showRate: state.settings.showRate }); const P = pacing(S, t); const R = campaignMetrics(C, S, t);
  const r1 = v => v == null ? null : Math.round(v * 1000) / 10; const rs = v => v == null ? null : Math.round(v);
  return {
    as_of: fmtD(t), event_started: S.event_started, target_version: S.target_version, targets: S.targets, actual: S.actual,
    attainment_pct: Object.fromEntries(Object.entries(S.attainment).map(([k, v]) => [k, r1(v)])),
    rates_pct: { lead_to_registration: r1(S.rates.lead_to_registration), confirmed_share_of_registrations: r1(S.rates.confirmed_share), registrant_show_up: r1(S.rates.registrant_show_up), confirmed_show_up: S.event_started ? r1(S.actual.registered_attended / Math.max(1, S.actual.confirmed)) : null },
    forecast_visitors: S.forecast_visitors, forecast_basis: S.forecast_basis, status_mix: S.status_mix,
    pacing: { expected_registrations_by_now: rs(P.expected), pct_of_plan: r1(P.ratio), status: P.band.label, rule_action: P.band.action || null },
    portfolio: { cost_basis: R.portfolio.cost_basis, avg_cost: rs(R.portfolio.avg_cost), avg_conversion_pct: r1(R.portfolio.avg_conversion) },
    campaigns: R.campaigns.map(m => ({ id: m.campaign_id, name: m.campaign, owner: m.owner, spend: m.spend, leads: m.leads, registrations: m.registrations, confirmed: m.confirmed, attended: m.attended, lead_to_reg_pct: r1(m.lead_to_reg), show_up_pct: r1(m.show_up), confirmed_rate_pct: r1(m.confirmed_rate), cost_per_attendee: rs(m.cost_per_attendee), cost_per_confirmed: rs(m.cost_per_confirmed), opt_out_pct: r1(m.opt_out_rate), decision: m.flag, reason: m.flag_reason, weakest_step: m.bottleneck })),
    last_7_days_vs_previous_7: recentByCampaign(t).map(x => ({ campaign: x.name, regs_last_7: x.now, regs_prev_7: x.prev, change: x.delta })),
  };
}
const TOOLS = () => [
  { name: 'get_briefing', description: 'START HERE. One compact call with targets, actuals, attainment, funnel rates (with the right bases), forecast, pacing status, every campaign with its metrics, decision and weakest step, and the last-7-days change by campaign.', inputSchema: { type: 'object', properties: { as_of: { type: 'string', description: 'YYYY-MM-DD, default dashboard date' } } }, execute: ({ as_of } = {}) => briefing(as_of) },
  { name: 'get_overview', description: 'Targets in effect, actuals, attainment, funnel rates, registration status mix, forecast and pacing status at an as-of date.', inputSchema: { type: 'object', properties: { as_of: { type: 'string', description: 'YYYY-MM-DD, default dashboard date' } } }, execute: ({ as_of } = {}) => { const t = as_of ? dayEnd(as_of) : T(); const S = snapshot(C, t, { event: EVENT, showRate: state.settings.showRate }); const P = pacing(S, t); const { _regs, _regStatus, _visitors, _ext, _validCk, ...o } = S; return { ...o, pacing: { expected_registrations_by_now: Math.round(P.expected), ratio: P.ratio && +P.ratio.toFixed(3), status: P.band.label, rule_action: P.band.action || null } }; } },
  { name: 'get_campaign_metrics', description: 'Per-campaign 2025 metrics (spend, reach, leads, registrations, confirmed, attended, rates, costs, opt-outs) with scale/change/stop flag, reason and bottleneck.', inputSchema: { type: 'object', properties: { as_of: { type: 'string' }, campaign: { type: 'string', description: 'optional campaign name or id filter' } } }, execute: ({ as_of, campaign } = {}) => { const t = as_of ? dayEnd(as_of) : T(); const S = snapshot(C, t, { event: EVENT }); const R = campaignMetrics(C, S, t); if (campaign) R.campaigns = R.campaigns.filter(m => (m.campaign + m.campaign_id).toLowerCase().includes(campaign.toLowerCase())); R.campaigns = R.campaigns.map(m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, typeof v === 'number' ? +v.toFixed(4) : v]))); return R; } },
  { name: 'get_recent_changes', description: 'New registrations and spend by campaign in the last 7 days vs the 7 days before the as-of date: what is driving change.', inputSchema: { type: 'object', properties: { as_of: { type: 'string' } } }, execute: ({ as_of } = {}) => recentByCampaign(as_of ? dayEnd(as_of) : T()) },
  { name: 'query_data', description: 'Flexible count/sum/avg over cleaned 2025 tables, filtered to the as-of date. Tables: people(person_id, person_type, external, first_seen_at, first_touch_source, first_campaign_id), registrations(registration_id, person_id, campaign_id, campaign_name, registered_at, external, status_as_of, attended), history(registration_id, effective_at, status), checkins(person_id, registration_id, campaign_id, occurred_at, result, verification, source, external, valid, hour, day), interactions(person_id, campaign_id, occurred_at, event_type: page_visit|registration_start|brochure_download|nurture_email_sent|nurture_email_opened|nurture_email_clicked|opted_out|event_question_submitted, external), marketing(campaign_id, campaign_name, activity_date, week, impressions, clicks, reported_reach, landing_page_sessions, registration_starts, marketing_spend_inr, platform), campaigns, targets. Campaign ids: C01 Ambassadors, C02 Paid Social, C03 Creators, C04 Partnerships, C05 Referrals, C06 Organic, C07 Community.', inputSchema: { type: 'object', properties: { table: { type: 'string' }, filters: { type: 'array', items: { type: 'object', properties: { field: { type: 'string' }, op: { type: 'string', enum: ['=', '!=', '>', '>=', '<', '<=', 'in', 'contains'] }, value: {} }, required: ['field', 'op', 'value'] } }, group_by: { type: 'array', items: { type: 'string' } }, metric: { type: 'string', description: 'count | count_distinct:<field> | sum:<field> | avg:<field> | min:<field> | max:<field>' }, as_of: { type: 'string' }, limit: { type: 'number' } }, required: ['table'] }, execute: (q) => { const S = snapshot(C, q.as_of ? dayEnd(q.as_of) : T(), { event: EVENT }); return queryData(C, S, q); } },
  { name: 'get_weekly_pacing', description: 'Weekly cumulative external registrations and spend up to the as-of date.', inputSchema: { type: 'object', properties: { as_of: { type: 'string' } } }, execute: ({ as_of } = {}) => weekly(C, as_of ? dayEnd(as_of) : T(), EVENT.history_start) },
  { name: 'get_data_quality', description: 'Duplicates removed, excluded people types, excluded scans, vendor credits.', inputSchema: { type: 'object', properties: {} }, execute: () => dataQuality(C, T()) },
  { name: 'get_plan_2026', description: '2026 Chennai plan: campaigns with budgets/owners/status, projection with and without the bets, channel detail, capacity, assumptions.', inputSchema: { type: 'object', properties: {} }, execute: () => ({ campaigns: state.plan.map(({ id, name, channel, bet, owner, budget, status, start_week, end_week, levers }) => ({ id, name, channel, bet, owner, budget, status, start_week, end_week, levers })), projection: state.plan.length ? plan() : 'No 2026 campaigns loaded yet' }) },
  { name: 'simulate_plan_change', description: 'What-if on the 2026 plan WITHOUT saving: give new budgets/statuses per campaign id and get projected visitors before and after.', inputSchema: { type: 'object', properties: { changes: { type: 'array', items: { type: 'object', properties: { campaign_id: { type: 'string' }, new_budget: { type: 'number' }, new_status: { type: 'string' } }, required: ['campaign_id'] } } }, required: ['changes'] }, execute: ({ changes }) => { const before = plan(); const camps = state.plan.map(c => { const ch = changes.find(x => x.campaign_id === c.id); return ch ? { ...c, ...(ch.new_budget != null ? { budget: ch.new_budget } : {}), ...(ch.new_status ? { status: ch.new_status } : {}) } : c; }); const after = planModel(C, camps, { ...PLAN_DEFAULTS, aware: state.settings.aware, premium: state.settings.premium }); return { before: { visitors: before.with_levers.visitors, budget: before.total_budget, cost_per_visitor: before.cost_per_visitor }, after: { visitors: after.with_levers.visitors, budget: after.total_budget, cost_per_visitor: after.cost_per_visitor } }; } },
  { name: 'list_tasks', description: 'All tasks with owner, due date, status, linked campaign.', inputSchema: { type: 'object', properties: {} }, execute: () => ({ today: new Date().toISOString().slice(0, 10), tasks: state.tasks.map(({ id, title, owner, due, status, campaign, source }) => ({ id, title, owner, due, status, campaign: state.plan.find(c => c.id === campaign)?.name || campaign || null, source })) }) },
  { name: 'propose_task', description: 'Propose a task for user confirmation. Does NOT create it.', inputSchema: { type: 'object', properties: { title: { type: 'string' }, owner: { type: 'string' }, due: { type: 'string', description: 'YYYY-MM-DD' }, campaign_id: { type: 'string', description: 'optional 2026 campaign id' }, reason: { type: 'string', description: 'the evidence behind it' } }, required: ['title', 'owner', 'due', 'reason'] }, execute: (t) => { const p = { kind: 'task', pid: uid('p'), ...t }; state.pending.push(p); renderChat(); return { status: 'proposal shown to the user; awaiting their confirmation', proposal_id: p.pid }; } },
  { name: 'propose_budget_change', description: 'Propose changing a 2026 campaign budget or status, for user confirmation. Does NOT apply it.', inputSchema: { type: 'object', properties: { campaign_id: { type: 'string' }, new_budget: { type: 'number' }, new_status: { type: 'string', enum: ['Planned', 'Active', 'Paused', 'Stopped'] }, reason: { type: 'string' } }, required: ['campaign_id', 'reason'] }, execute: (b) => { const c = state.plan.find(x => x.id === b.campaign_id); if (!c) throw new Error('No 2026 campaign with id ' + b.campaign_id + '. Call get_plan_2026 for ids.'); const p = { kind: 'budget', pid: uid('p'), ...b, name: c.name, old_budget: c.budget, old_status: c.status }; state.pending.push(p); renderChat(); return { status: 'proposal shown; awaiting confirmation', proposal_id: p.pid }; } },
];
// Gemini (through our /api/chat function, which keeps the API key on the server)
function geminiSchema(s) {
  const t = String((s && s.type) || 'string').toUpperCase(); const o = { type: t };
  if (s && s.description) o.description = s.description; if (s && s.enum) o.enum = s.enum;
  if (t === 'OBJECT') { o.properties = {}; for (const [k, v] of Object.entries((s && s.properties) || {})) o.properties[k] = geminiSchema(v && v.type ? v : { ...(v || {}), type: 'string' }); if (s && s.required) o.required = s.required; }
  if (t === 'ARRAY') o.items = geminiSchema((s && s.items) || { type: 'string' });
  return o;
}
const toolDecls = tools => tools.map(t => { const d = { name: t.name, description: t.description }; if (t.inputSchema && Object.keys(t.inputSchema.properties || {}).length) d.parameters = geminiSchema(t.inputSchema); return d; });
async function callGemini(body) {
  const r = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { const e = new Error(j.error || 'HTTP ' + r.status); e.status = r.status; throw e; }
  return j;
}
async function ask(text) {
  if (!text.trim()) return;
  if (!state.aiOpen) { state.aiOpen = true; render(); }
  state.chat.push({ role: 'user', content: text }); const msg = { role: 'assistant', content: '', tools: [], busy: true, t0: Date.now() }; state.chat.push(msg); renderChat();
  if (!AI_ON) { msg.content = 'The AI analyst is not switched on yet: add GEMINI_API_KEY in the Vercel project settings (see the README). Every dashboard page still works without it.'; msg.busy = false; renderChat(); return; }
  let hist = state.chat.filter(m => m !== msg && m.content).slice(-14).map(m => ({ role: m.role === 'assistant' ? 'model' : 'user', text: m.content }));
  while (hist.length && hist[0].role !== 'user') hist.shift();
  const contents = []; for (const m of hist) { const last = contents[contents.length - 1]; if (last && last.role === m.role) last.parts[0].text += '\n\n' + m.text; else contents.push({ role: m.role, parts: [{ text: m.text }] }); }
  const tools = TOOLS(); const decls = toolDecls(tools);
  try {
    for (let step = 0; step < 8; step++) {
      const r = await callGemini({ system: SYS(), contents, tools: decls }); msg.model = r.model;
      const content = r.content && r.content.parts ? r.content : { role: 'model', parts: [{ text: '' }] }; content.role = 'model'; contents.push(content);
      const calls = content.parts.filter(p => p.functionCall);
      const txt = content.parts.filter(p => p.text && !p.thought).map(p => p.text).join('');
      if (txt) { msg.content = txt; renderChat(); }
      if (!calls.length) break;
      const responses = [];
      for (const p of calls) {
        const { name, args, id } = p.functionCall; const t = tools.find(x => x.name === name); msg.tools.push(name); renderChat();
        let result; try { result = t ? await t.execute(args || {}) : { error: 'Unknown tool ' + name }; } catch (e) { result = { error: e.message }; }
        const fr = { name, response: { result: JSON.parse(JSON.stringify(result === undefined ? null : result)) } }; if (id) fr.id = id;
        responses.push({ functionResponse: fr });
      }
      contents.push({ role: 'user', parts: responses });
      if (step === 7 && !msg.content) msg.content = 'I stopped after several data look-ups without an answer. Try a narrower question.';
    }
    if (!msg.content) msg.content = 'I could not produce an answer. Try rephrasing the question.';
  } catch (e) { msg.content = e.status === 429 ? 'The free Gemini quota is used up for the moment. Wait a minute and try again.' : 'The AI request failed: ' + e.message; }
  msg.secs = Math.round((Date.now() - msg.t0) / 1000); msg.busy = false; renderChat();
}
async function confirmPending(pid, ok) {
  const p = state.pending.find(x => x.pid === pid); if (!p) return; state.pending = state.pending.filter(x => x.pid !== pid);
  if (ok && p.kind === 'task') { await Store.put('tasks', uid('task'), { title: p.title, owner: p.owner, due: p.due, campaign: p.campaign_id || '', status: 'To do', source: 'ai', reason: p.reason, created: Date.now() }); state.chat.push({ role: 'user', content: `[I confirmed the task "${p.title}" for ${p.owner}, due ${p.due}. It is now saved in Execute.]` }); toast('Task saved to Execute'); }
  else if (ok && p.kind === 'budget') { const c = state.plan.find(x => x.id === p.campaign_id); if (c) { const { id, ...rest } = c; await Store.put('plan26', id, { ...rest, ...(p.new_budget != null ? { budget: p.new_budget } : {}), ...(p.new_status ? { status: p.new_status } : {}) }); state.chat.push({ role: 'user', content: `[I confirmed the change to "${c.name}". It is saved and the plan has recomputed.]` }); toast('Campaign updated'); } }
  else state.chat.push({ role: 'user', content: `[I dismissed the proposal${p.title ? ' "' + p.title + '"' : ''}.]` });
  renderChat(); render();
}
function md(s) {
  let t = String(s || '')
    .replace(/\$+([^$]*)\$+/g, (m, x) => x.replace(/\\text\{([^}]*)\}/g, '$1').replace(/\\%/g, '%').replace(/\\times/g, '×').replace(/\\div/g, '÷').replace(/\\approx/g, '≈').replace(/\\[a-z]+/g, '').replace(/[{}]/g, ''))
    .replace(/^-{3,}\s*$/gm, '');
  const lines = esc(t).split('\n'); let html = '', list = null;
  const inline = x => x.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const close = () => { if (list) { html += `</${list}>`; list = null; } };
  for (const raw of lines) {
    const line = raw.replace(/\s+$/, '');
    let m;
    if ((m = line.match(/^\s*#{1,6}\s+(.*)$/))) { close(); html += `<div class="mh">${inline(m[1])}</div>`; }
    else if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) { if (list !== 'ul') { close(); html += '<ul>'; list = 'ul'; } html += `<li>${inline(m[1])}</li>`; }
    else if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) { if (list !== 'ol') { close(); html += '<ol>'; list = 'ol'; } html += `<li>${inline(m[1])}</li>`; }
    else if (!line.trim()) { close(); html += '<div class="gap"></div>'; }
    else { close(); html += `<div>${inline(line)}</div>`; }
  }
  close(); return html;
}
const TOOL_LABEL = {
  get_briefing: 'Dashboard summary', get_overview: 'Targets and funnel', get_campaign_metrics: 'Campaign metrics', get_recent_changes: 'Last 7 days',
  query_data: 'Raw records', get_weekly_pacing: 'Weekly pacing', get_data_quality: 'Data quality', get_plan_2026: '2026 plan',
  simulate_plan_change: 'What-if on 2026 plan', list_tasks: 'Task list', propose_task: 'Task drafted for approval', propose_budget_change: 'Budget change drafted for approval',
};
const toolLabel = n => TOOL_LABEL[n] || n.replace(/_/g, ' ');
const modelLabel = m => !m ? 'Gemini' : m.replace(/^gemini-/i, 'Gemini ').replace(/-preview$/i, ' preview').replace(/-/g, ' ').replace(/\b(flash|pro|lite)\b/gi, s => s[0].toUpperCase() + s.slice(1));
function sourcesLine(m) {
  const names = [...new Set(m.tools || [])]; if (!names.length) return '';
  return `<div class="srcs"><span class="srcs-k">Sources checked</span>${names.map(n => `<span class="src">${esc(toolLabel(n))}</span>`).join('')}</div>`;
}
function renderChat() {
  const box = $('#chatlog'); if (!box) return;
  box.innerHTML = state.chat.filter(m => !(m.role === 'user' && m.content.startsWith('['))).map(m => `<div class="msg ${m.role}">${m.role === 'assistant' ? `${sourcesLine(m)}${m.content ? md(m.content) : (m.busy ? `<span class="busy">${m.tools && m.tools.length ? 'Reading ' + esc(toolLabel(m.tools.at(-1)).toLowerCase()) + '…' : 'Thinking…'}</span>` : '')}${!m.busy && m.secs != null ? `<div class="meta2">${esc(modelLabel(m.model))} · answered in ${m.secs}s</div>` : ''}` : esc(m.content)}</div>`).join('') + state.pending.map(p => `<div class="prop"><b>${p.kind === 'task' ? 'Proposed task' : 'Proposed campaign change'}</b><div>${p.kind === 'task' ? `${esc(p.title)} · ${esc(p.owner)} · due ${esc(p.due)}` : `${esc(p.name)}: ${p.new_budget != null ? inr(p.old_budget) + ' → ' + inr(p.new_budget) : ''} ${p.new_status ? esc(p.old_status) + ' → ' + esc(p.new_status) : ''}`}</div><div class="sub">${esc(p.reason || '')}</div><button class="btn sm" data-pc="${esc(p.pid)}">Confirm</button> <button class="btn ghost sm" data-pd="${esc(p.pid)}">Dismiss</button></div>`).join('');
  box.scrollTop = box.scrollHeight;
}

// ---------- render & events ----------
const TABS = [['measure', '1', 'Measure', 'Targets, funnel, forecast'], ['diagnose', '2', 'Diagnose', 'What works, what doesn\'t'], ['decide', '3', 'Decide', 'Where money should go'], ['execute', '4', 'Execute', 'Campaigns, tasks, owners'], ['data', '5', 'Data', 'Edit the records']];
const TIMED = new Set(['measure', 'diagnose', 'decide']);
function renderTimeline() {
  const tl = $('#timeline'); tl.classList.toggle('hide', !TIMED.has(state.tab));
  const r = $('#tl'); r.max = LAST_DAY; if (document.activeElement !== r) r.value = state.day;
  const iso = asOfISO(); const t = T();
  $('#tl-date').textContent = nice(iso);
  const toFest = Math.ceil((EVENT.starts - t) / DAY);
  $('#tl-sub').textContent = t < EVENT.starts ? `Day ${state.day + 1} of the campaign · ${toFest} day${toFest === 1 ? '' : 's'} to the fest` : t <= EVENT.ends + DAY ? 'Fest days: gate data is live' : 'After the fest: final results';
  const pos = m => ((m - EVENT.history_start) / DAY / LAST_DAY * 100).toFixed(2) + '%';
  const marks = [[EVENT.history_start, 'Start'], [C.targets[1]?.effective_at, 'Targets revised'], [EVENT.starts, '<b>Fest</b>']].filter(x => x[0] != null);
  $('#tl-marks').innerHTML = marks.map(([m, l], i) => `<span style="left:${pos(m)};${i === 0 ? 'transform:none' : ''}">${l} · ${niceShort(fmtD(m))}</span>`).join('');
}
function render() {
  $('#nav').innerHTML = TABS.map(([k, n, l, d]) => `<button class="${state.tab === k ? 'on' : ''}" data-tab="${k}"><b><em>${n}</em>${l}</b><span>${d}</span></button>`).join('') + `<div class="navnote">Measure, Diagnose and Decide replay the provided 2025 campaign data: drag the timeline to see what the team knew on any day. Decide and Execute also run the 2026 Chennai plan.</div>`;
  $('#mode').textContent = { shared: 'Saved to the shared database', browser: 'Saved in this browser only', 'read-only': 'View only', starting: 'Connecting…' }[state.mode];
  renderTimeline();
  const v = { measure: vMeasure, diagnose: vDiagnose, decide: vDecide, execute: vExecute, data: vData }[state.tab];
  try { $('#view').innerHTML = v(); } catch (e) { $('#view').innerHTML = `<div class="card">Could not compute this view: ${esc(e.message)}. Check recent data edits.</div>`; console.error(e); }
  document.body.classList.toggle('ai-on', state.aiOpen);
}
let playH = null;
function setDay(d) { state.day = Math.max(0, Math.min(LAST_DAY, d)); render(); }
function stopPlay() { clearInterval(playH); playH = null; $('#tl-play').textContent = '▶ Replay'; }
document.addEventListener('input', e => {
  if (e.target.id === 'tl') { setDay(Number(e.target.value)); return; }
  if (e.target.dataset.aware) { $('#lv-' + e.target.dataset.aware).textContent = pct(Number(e.target.value)); return; }
  if (e.target.dataset.set) { const k = e.target.dataset.set, v = Number(e.target.value); $('#lv-' + k).textContent = k === 'premium' ? '+' + pct(v) : pct(v); return; }
  if (e.target.id === 'dsearch') { clearTimeout(window._st); const v = e.target.value; window._st = setTimeout(() => { state.dataSearch = v; render(); const i = $('#dsearch'); if (i) { i.focus(); i.setSelectionRange(v.length, v.length); } }, 300); }
});
document.addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { state.tab = b.dataset.tab; state.editing = null; render(); window.scrollTo(0, 0); return; }
  if (b.dataset.pc) return confirmPending(b.dataset.pc, true);
  if (b.dataset.pd) return confirmPending(b.dataset.pd, false);
  if (b.dataset.q) { ask(b.dataset.q); return; }
  const act = b.dataset.act; if (!act) return;
  if (act === 'tl-back') { stopPlay(); setDay(state.day - 7); }
  if (act === 'tl-fwd') { stopPlay(); setDay(state.day + 7); }
  if (act === 'tl-end') { stopPlay(); setDay(LAST_DAY); }
  if (act === 'tl-play') { if (playH) { stopPlay(); return; } if (state.day >= LAST_DAY) setDay(0); b.textContent = '❚❚ Pause'; playH = setInterval(() => { if (state.day >= LAST_DAY) return stopPlay(); setDay(state.day + 2); }, 160); }
  if (act === 'seed') { for (const c of DEFAULT_PLAN) await Store.put('plan26', uid('c26'), c); toast('Default 2026 plan loaded'); }
  if (act === 'addcamp') await Store.put('plan26', uid('c26'), { name: 'New campaign', channel: 'Organic Search', levers: [], bet: null, owner: '', budget: 0, status: 'Planned', start_week: 1, end_week: 12 });
  if (act === 'delcamp') { const id = b.closest('tr').dataset.id; if (confirm('Delete this campaign?')) await Store.del('plan26', id); }
  if (act === 'deltask') { await Store.del('tasks', b.closest('[data-tid]').dataset.tid); }
  if (act === 'editrow') { const s = SCHEMA[state.dataTable]; const row = C[state.dataTable].find(r => String(r[s.id]) === b.dataset.id); state.editing = { id: b.dataset.id, row: { ...row } }; render(); }
  if (act === 'addrow') { state.editing = { isNew: true, row: {} }; render(); }
  if (act === 'cancelrow') { state.editing = null; render(); }
  if (act === 'delrow') { const id = state.editing.id; await Store.put('edits', uid('edit'), { table: state.dataTable, op: 'delete', rid: id, at: Date.now() }); state.editing = null; toast('Row deleted (undo below)'); render(); }
  if (act === 'undoedit') await Store.del('edits', b.dataset.id);
  if (act === 'resetedits') { if (confirm('Undo every data edit and return to the original 2025 data?')) for (const x of [...state.edits]) await Store.del('edits', x.id); }
  if (act === 'toggleai') { state.aiOpen = !state.aiOpen; render(); }
});
document.addEventListener('change', async e => {
  const el = e.target;
  if (el.id === 'dtable') { state.dataTable = el.value; state.editing = null; state.dataSearch = ''; render(); return; }
  if (el.dataset.f) { const id = el.closest('tr').dataset.id; const c = state.plan.find(x => x.id === id); if (!c) return; let v = el.value; if (['budget', 'start_week', 'end_week'].includes(el.dataset.f)) v = Number(v) || 0; if (c[el.dataset.f] === v) return; const { id: _, ...rest } = c; await Store.put('plan26', id, { ...rest, [el.dataset.f]: v }); return; }
  if (el.dataset.t) { const id = el.closest('[data-tid]').dataset.tid; const t = state.tasks.find(x => x.id === id); if (!t || t[el.dataset.t] === el.value) return; const { id: _, ...rest } = t; await Store.put('tasks', id, { ...rest, [el.dataset.t]: el.value }); return; }
  if (el.dataset.aware) { await Store.settings({ aware: { ...state.settings.aware, [el.dataset.aware]: Number(el.value) } }); render(); return; }
  if (el.dataset.set) { await Store.settings({ [el.dataset.set]: Number(el.value) }); render(); return; }
});
document.addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target;
  if (f.id === 'taskform') { const d = Object.fromEntries(new FormData(f)); await Store.put('tasks', uid('task'), { ...d, status: 'To do', source: 'team', created: Date.now() }); toast('Task added'); return; }
  if (f.id === 'chatform') { const i = f.querySelector('textarea'); const v = i.value; i.value = ''; ask(v); return; }
  if (f.id === 'rowform') {
    const s = SCHEMA[state.dataTable]; const d = Object.fromEntries(new FormData(f)); const row = {};
    for (const [k, t] of s.fields) { let v = d[k]; if (t === 'n') { v = v === '' ? null : Number(v); if (v != null && isNaN(v)) return toast(k + ' must be a number'); } if (t === 't') { v = parseT(v); if (d[k] && v == null) return toast(k + ' must be YYYY-MM-DD HH:MM'); } if (t === 's') v = v === '' ? null : v; row[k] = v; }
    const e2 = state.editing;
    if (e2.isNew) { if (!row[s.id]) return toast(s.id + ' is required'); await Store.put('edits', uid('edit'), { table: state.dataTable, op: 'add', rid: row[s.id], row, at: Date.now() }); }
    else { const changed = Object.fromEntries(Object.entries(row).filter(([k, v]) => v !== e2.row[k])); if (!Object.keys(changed).length) { state.editing = null; render(); return; } await Store.put('edits', uid('edit'), { table: state.dataTable, op: 'set', rid: e2.id, row: changed, at: Date.now() }); }
    state.editing = null; toast('Saved: every page now uses the edited data'); render();
  }
});
document.addEventListener('keydown', e => { if (e.target.matches('#chatform textarea') && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); e.target.form.requestSubmit(); } });
// tooltips
const tip = $('#tip');
document.addEventListener('mousemove', e => { const el = e.target.closest && e.target.closest('[data-tip]'); if (!el) { tip.classList.remove('on'); return; } tip.textContent = el.getAttribute('data-tip'); tip.classList.add('on'); const x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8), y = Math.min(e.clientY + 14, window.innerHeight - tip.offsetHeight - 8); tip.style.left = x + 'px'; tip.style.top = y + 'px'; });

(async () => {
  state.chat.push({ role: 'assistant', content: 'Hi! I read the live dashboard data through tools: the 2025 campaign, the 2026 plan and your tasks, at whatever date the timeline shows. Try the four-step workflow below. I can propose tasks or budget changes, and they only save after you click Confirm.' });
  render(); renderChat();
  await Store.init();
  AI_ON = !!(window.APP_CONFIG && window.APP_CONFIG.aiEnabled);
  $('#aistate').textContent = AI_ON ? 'Gemini · reads the app\'s live data' : 'AI not switched on yet (see README)';
})();
