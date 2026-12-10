/* Daily Spend — all data stays in this browser (localStorage). No server, no tracking. */
'use strict';

const VERSION = '1.1.0';
const KEY = 'dailyspend.v1';
const DEFAULT_CATS = [
  { id: 'food', name: 'Food & Drinks', icon: '🍜', budget: 450 },
  { id: 'transport', name: 'Transport', icon: '🚗', budget: 150 },
  { id: 'bills', name: 'Bills & Subscriptions', icon: '🧾', budget: 120 },
  { id: 'shopping', name: 'Shopping', icon: '🛍️', budget: 150 },
  { id: 'fun', name: 'Entertainment', icon: '🎬', budget: 100 },
  { id: 'edu', name: 'Education', icon: '📚', budget: 80 },
  { id: 'health', name: 'Health', icon: '💊', budget: 50 },
  { id: 'other', name: 'Others', icon: '📦', budget: 50 },
];
const PAYS = ['Cash', 'E-Wallet', 'Debit', 'Credit', 'Bank'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/* ---------------- storage ---------------- */
function normalize(d) {
  d = d && typeof d === 'object' ? d : {};
  d.entries = Array.isArray(d.entries) ? d.entries.filter(validEntry) : [];
  d.settings = Object.assign({ income: 1500, goal: 0.10, currency: 'RM', lastBackup: null }, d.settings || {});
  if (!Array.isArray(d.cats) || !d.cats.length) d.cats = DEFAULT_CATS.map(c => ({ ...c }));
  return d;
}
function validEntry(e) {
  return e && typeof e.id === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && typeof e.amount === 'number' && isFinite(e.amount) && e.amount >= 0;
}
function load() {
  try { return normalize(JSON.parse(localStorage.getItem(KEY))); } catch { return normalize(null); }
}
let db = load();
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(db)); }
  catch { toast('Could not save — storage full?'); }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const pad = n => String(n).padStart(2, '0');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = a => a.reduce((s, e) => s + e.amount, 0);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
function todayStr() { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
const thisMonth = () => todayStr().slice(0, 7);
const thisYear = () => +todayStr().slice(0, 4);
function daysIn(ym) { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); }
function shiftMonth(ym, n) { let [y, m] = ym.split('-').map(Number); m += n; while (m < 1) { m += 12; y--; } while (m > 12) { m -= 12; y++; } return `${y}-${pad(m)}`; }
function monthName(ym, long = true) { const [y, m] = ym.split('-').map(Number); return `${(long ? MONTHS_LONG : MONTHS)[m - 1]} ${y}`; }
function parseDate(ds) { const [y, m, d] = ds.split('-').map(Number); return new Date(y, m - 1, d); }
function dayLabel(ds) {
  const t = todayStr();
  if (ds === t) return 'Today';
  const y = new Date(); y.setDate(y.getDate() - 1);
  if (ds === `${y.getFullYear()}-${pad(y.getMonth() + 1)}-${pad(y.getDate())}`) return 'Yesterday';
  const d = parseDate(ds); return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`;
}
function money(n, dec = 2) {
  const s = Math.abs(n).toLocaleString('en-MY', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return `${n < -0.004 ? '−' : ''}${db.settings.currency} ${s}`;
}
const pct = (n) => `${Math.round(n * 100)}%`;
const cat = id => db.cats.find(c => c.id === id) || { id, name: 'Others', icon: '📦', budget: 0 };
const totalBudget = () => db.cats.reduce((s, c) => s + (+c.budget || 0), 0);
const inPeriod = prefix => db.entries.filter(e => e.date.startsWith(prefix));

/* soft colour behind each category icon */
const TINTS = { food: 'rgba(244,114,48,.16)', transport: 'rgba(37,125,224,.16)', bills: 'rgba(0,184,148,.17)', shopping: 'rgba(238,127,172,.22)', fun: 'rgba(106,76,226,.16)', edu: 'rgba(242,166,0,.2)', health: 'rgba(10,172,35,.15)', other: 'rgba(120,128,160,.18)' };
const EXTRA_TINTS = Object.values(TINTS);
function tint(id) {
  if (TINTS[id]) return `style="--tint:${TINTS[id]}"`;
  const i = Math.max(0, db.cats.findIndex(c => c.id === id));
  return `style="--tint:${EXTRA_TINTS[i % EXTRA_TINTS.length]}"`;
}
/* decorative mountain illustration for hero cards */
function art() {
  return `<div class="art" aria-hidden="true"><svg viewBox="0 0 400 160" preserveAspectRatio="none">
    <path d="M0 112 L52 74 L96 98 L158 34 L214 92 L268 52 L330 96 L400 64 V160 H0Z" fill="rgba(255,255,255,.10)"/>
    <path d="M158 34 L176 52 L166 50 L158 58 L149 49 L141 51Z" fill="rgba(255,255,255,.32)"/>
    <path d="M268 52 L282 66 L273 64 L266 70 L259 63 L254 65Z" fill="rgba(255,255,255,.28)"/>
    <path d="M0 140 L70 100 L128 126 L200 84 L270 128 L336 104 L400 122 V160 H0Z" fill="rgba(255,255,255,.14)"/>
  </svg></div>`;
}
function scene() {
  return `<svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <circle cx="300" cy="90" r="46" fill="rgba(255,236,190,.85)"/>
    <circle cx="300" cy="90" r="74" fill="rgba(255,236,190,.15)"/>
    <g fill="rgba(255,255,255,.55)"><ellipse cx="90" cy="70" rx="46" ry="14"/><ellipse cx="120" cy="60" rx="30" ry="14"/><ellipse cx="350" cy="170" rx="38" ry="11"/></g>
    <path d="M0 250 L70 170 L120 215 L200 110 L280 205 L330 160 L400 215 V420 H0Z" fill="rgba(255,255,255,.16)"/>
    <path d="M200 110 L228 144 L212 140 L200 152 L188 140 L172 144Z" fill="rgba(255,255,255,.75)"/>
    <path d="M70 170 L90 193 L78 190 L70 198 L62 190 L52 193Z" fill="rgba(255,255,255,.6)"/>
    <path d="M0 300 L90 236 L160 280 L250 214 L340 276 L400 250 V420 H0Z" fill="rgba(255,255,255,.22)"/>
    <g fill="rgba(20,30,90,.35)">${[30, 60, 330, 360, 385].map((x, i) => `<path d="M${x} ${330 - i % 2 * 8} l14 34 h-28z M${x} ${348 - i % 2 * 8} l18 40 h-36z"/>`).join('')}</g>
    <path d="M0 360 C100 330 300 340 400 320 V420 H0Z" fill="rgba(255,255,255,.28)"/>
  </svg>`;
}
function status(ratio) {
  if (ratio > 1) return { cls: 'bad', label: '✕ Over' };
  if (ratio >= 0.8) return { cls: 'warn', label: '! Near limit' };
  return { cls: 'good', label: '✓ On track' };
}
function niceMax(v) {
  if (v <= 0) return 10;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  for (const m of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}

/* ---------------- ui state ---------------- */
const ui = { tab: 'today', month: thisMonth(), year: thisYear(), editId: null, back: 'today', form: null };
function freshForm(e) {
  return e ? { amount: String(e.amount), item: e.item || '', cat: e.cat, type: e.type || 'Need', pay: e.pay || 'Cash', date: e.date, note: e.note || '' }
    : { amount: '', item: '', cat: '', type: 'Need', pay: lastPay(), date: todayStr(), note: '' };
}
function lastPay() { const e = db.entries[db.entries.length - 1]; return e ? e.pay : 'Cash'; }

/* ---------------- views ---------------- */
const views = {};

views.today = () => {
  const t = todayStr(), d = new Date();
  const todays = db.entries.filter(e => e.date === t);
  const mEntries = inPeriod(thisMonth());
  const mTotal = sum(mEntries), budget = totalBudget();
  const name = (db.settings.name || '').trim();
  const ratio = budget ? mTotal / budget : 0, st = status(ratio);
  const hour = d.getHours(), hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  return `
    <div class="greet">
      <div><h1>${name ? `Hi, ${esc(name)} 👋` : `${hello} 👋`}</h1><p>${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS_LONG[d.getMonth()]} · track your spending</p></div>
      <button class="avatar" data-act="goto-settings" aria-label="Settings">${name ? esc(name[0].toUpperCase()) : '☺'}</button>
    </div>
    ${backupBanner()}
    <div class="card hero">
      ${art()}
      <div class="label">Spent today</div>
      <div class="big">${money(sum(todays))}</div>
      <div class="sub">This month ${money(mTotal, 0)}${budget ? ` of ${money(budget, 0)}` : ''} <span class="pill">${st.label}</span></div>
      <div class="progress ${st.cls}" role="img" aria-label="${pct(ratio)} of monthly budget used"><span style="width:${Math.min(100, ratio * 100)}%"></span></div>
    </div>
    ${entryForm()}
    ${todays.length ? `<div class="section-title"><span>Today’s spending</span><span>${todays.length} item${todays.length > 1 ? 's' : ''}</span></div>${txList(todays, false)}` : ''}
  `;
};

views.edit = () => {
  const e = db.entries.find(x => x.id === ui.editId);
  if (!e) { ui.tab = ui.back; return views[ui.tab](); }
  return `
    <button class="back" data-act="cancel-edit">‹ Back</button>
    <h1 class="page-title">Edit spending</h1>
    ${entryForm(true)}
    <button class="btn danger" data-act="delete">Delete entry</button>
  `;
};

function entryForm(editing = false) {
  const f = ui.form;
  const picks = editing ? [] : quickPicks();
  return `
    ${picks.length ? `<div class="section-title"><span>Quick add</span><span>tap to fill</span></div>
      <div class="picks">${picks.map((p, i) => `<button class="pick" data-act="pick" data-i="${i}"><span class="ic" ${tint(p.cat)}>${esc(cat(p.cat).icon)}</span><span>${esc(p.item)}<small>${money(p.amount)}</small></span></button>`).join('')}</div>` : ''}
    ${editing ? '' : `<div class="section-title"><span>New spending</span></div>`}
    <div class="card amount-card">
      <div class="lbl">How much?</div>
      <div class="amount"><span class="cur">${esc(db.settings.currency)}</span>
        <input id="f-amount" inputmode="decimal" enterkeyhint="next" autocomplete="off" placeholder="0.00" value="${esc(f.amount)}" aria-label="Amount"></div>
    </div>
    <div class="chips" role="radiogroup" aria-label="Category">
      ${db.cats.map(c => `<button class="chip${f.cat === c.id ? ' on' : ''}" data-act="cat" data-id="${esc(c.id)}" role="radio" aria-checked="${f.cat === c.id}"><span class="ic" ${tint(c.id)}>${esc(c.icon)}</span>${esc(shortName(c.name))}</button>`).join('')}
    </div>
    <div class="list">
      <div class="cell"><label for="f-item">Item</label><input id="f-item" list="dl-items" maxlength="60" placeholder="e.g. Nasi lemak" value="${esc(f.item)}" enterkeyhint="done" autocomplete="off"></div>
      <div class="field"><span class="k">Type</span><div class="seg">${['Need', 'Want'].map(t => `<button data-act="type" data-v="${t}" class="${f.type === t ? 'on' : ''}">${t}</button>`).join('')}</div></div>
      <div class="field"><span class="k">Paid with</span><div class="seg">${PAYS.map(p => `<button data-act="pay" data-v="${p}" class="${f.pay === p ? 'on' : ''}">${p}</button>`).join('')}</div></div>
      <div class="cell"><label for="f-date">Date</label><input id="f-date" type="date" value="${esc(f.date)}" max="2099-12-31"></div>
      <div class="cell"><label for="f-note">Note</label><input id="f-note" maxlength="120" placeholder="Optional" value="${esc(f.note)}" autocomplete="off"></div>
    </div>
    <datalist id="dl-items">${[...new Set(db.entries.slice(-300).map(e => e.item).filter(Boolean))].slice(-80).map(i => `<option value="${esc(i)}">`).join('')}</datalist>
    <button class="btn" data-act="save">${editing ? 'Save changes' : 'Add spending'} <span class="arrow">→</span></button>
  `;
}
function shortName(n) { return n.replace(' & Subscriptions', '').replace(' & Drinks', '').replace('Entertainment', 'Fun'); }

function quickPicks() {
  const map = new Map();
  for (const e of db.entries.slice(-150)) {
    if (!e.item) continue;
    const k = e.item.trim().toLowerCase();
    const m = map.get(k) || { n: 0 };
    map.set(k, { ...e, n: m.n + 1 });
  }
  return ui._picks = [...map.values()].filter(p => p.n >= 2).sort((a, b) => b.n - a.n).slice(0, 8);
}

function backupBanner() {
  const n = db.entries.length; if (n < 15) return '';
  const last = db.settings.lastBackup ? (Date.now() - db.settings.lastBackup) / 864e5 : Infinity;
  if (last < 14) return '';
  return `<div class="card banner"><div class="grow"><b>Back up your data</b>${last === Infinity ? 'You haven’t saved a backup yet.' : `Last backup ${Math.floor(last)} days ago.`}</div><button data-act="export">Back up</button></div>`;
}

function txList(entries, grouped = true) {
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date) || (b.ts || 0) - (a.ts || 0));
  const row = e => {
    const c = cat(e.cat);
    return `<button class="cell ind tx" data-act="edit" data-id="${esc(e.id)}"><span class="ic" ${tint(e.cat)}>${esc(c.icon)}</span>
      <div class="grow"><div class="t">${esc(e.item || c.name)}</div><div class="s">${esc(c.name)} · ${esc(e.pay || '')}${e.note ? ' · ' + esc(e.note) : ''}</div></div>
      <div class="amt">${money(e.amount)}${e.type === 'Want' ? '<small>Want</small>' : ''}</div></button>`;
  };
  if (!grouped) return `<div class="list">${sorted.map(row).join('')}</div>`;
  const days = new Map();
  for (const e of sorted) { if (!days.has(e.date)) days.set(e.date, []); days.get(e.date).push(e); }
  return [...days].map(([d, es]) => `<div class="day-h"><span>${dayLabel(d)}</span><span>${money(sum(es))}</span></div><div class="list">${es.map(row).join('')}</div>`).join('');
}

/* ---- month dashboard ---- */
views.month = () => {
  const ym = ui.month, es = inPeriod(ym), total = sum(es), budget = totalBudget();
  const isCur = ym === thisMonth(), isFuture = ym > thisMonth();
  const nDays = daysIn(ym), elapsed = isCur ? +todayStr().slice(8) : nDays;
  const ratio = budget ? total / budget : 0, st = status(ratio);
  const head = `<div class="switcher"><button class="icon-btn" data-act="m-prev" aria-label="Previous month">‹</button><h1>${monthName(ym)}</h1><button class="icon-btn" data-act="m-next" aria-label="Next month" ${isFuture ? 'disabled' : ''}>›</button></div>`;
  if (!es.length) return head + emptyState(isFuture ? 'This month hasn’t started yet.' : `No spending logged for ${monthName(ym)}.`);
  const proj = isCur ? total / elapsed * nDays : total;
  const need = sum(es.filter(e => e.type !== 'Want')), want = total - need;
  return `${head}
  <div class="grid">
    <div class="card hero span">
      ${art()}
      <div class="label">Spent${isCur ? ' so far' : ''}</div>
      <div class="big">${money(total)}</div>
      <div class="sub">of ${money(budget, 0)} budget <span class="pill">${st.label}</span></div>
      <div class="progress ${st.cls}" role="img" aria-label="${pct(ratio)} of budget used"><span style="width:${Math.min(100, ratio * 100)}%"></span></div>
      <div class="stats">
        <div class="stat"><div class="k">${total > budget ? 'Over by' : 'Left'}</div><div class="v">${money(Math.abs(budget - total), 0)}</div></div>
        <div class="stat"><div class="k">Per day</div><div class="v">${money(total / elapsed, 0)}</div></div>
        <div class="stat"><div class="k">${isCur ? 'Projected' : 'Purchases'}</div><div class="v">${isCur ? money(proj, 0) : es.length}</div></div>
      </div>
    </div>
    <div class="card span"><h2>Daily spending</h2>${dailyChart(ym, es, elapsed)}</div>
    <div>
      <div class="section-title"><span>Insights</span></div>
      <div class="card"><ul class="insights">${monthInsights(ym, es).map(insight).join('')}</ul></div>
      <div class="section-title"><span>Need vs Want</span></div>
      <div class="card">${needWant(need, want)}</div>
    </div>
    <div>
      <div class="section-title"><span>Categories</span><span>Budget</span></div>
      <div class="card" style="padding-top:6px;padding-bottom:6px">${catRows(es, 1)}</div>
    </div>
  </div>
  <div class="section-title"><span>All spending</span><span>${es.length} items</span></div>
  ${txList(es)}`;
};

function dailyChart(ym, es, elapsed) {
  const n = daysIn(ym), per = Array(n).fill(0);
  es.forEach(e => { per[+e.date.slice(8) - 1] += e.amount; });
  const max = niceMax(Math.max(...per)), avg = sum(es) / elapsed;
  const bars = per.map((v, i) => {
    const day = i + 1, future = day > elapsed;
    const tip = `<b>${day} ${MONTHS[+ym.slice(5) - 1]}</b> · ${money(v)}`;
    return `<div class="b${future ? ' off' : ''}" data-tip="${esc(tip)}">${v > 0 ? `<i style="height:${v / max * 100}%"></i>` : ''}</div>`;
  }).join('');
  const labels = per.map((_, i) => `<span>${[1, 8, 15, 22, 29].includes(i + 1) ? i + 1 : ''}</span>`).join('');
  return `<div class="chart"><div class="bars">
      <div class="gl" style="top:0"><span>${money(max, 0)}</span></div>
      <div class="gl ref" style="bottom:${avg / max * 100}%"><span>avg ${money(avg, 0)}</span></div>
      ${bars}</div><div class="xl">${labels}</div></div>`;
}

function needWant(need, want) {
  const t = need + want || 1;
  return `<div class="split" role="img" aria-label="Need ${pct(need / t)}, Want ${pct(want / t)}">
      ${need > 0 ? `<i style="flex:${need};background:var(--need)"></i>` : ''}${want > 0 ? `<i style="flex:${want};background:var(--want)"></i>` : ''}</div>
    <div class="kv"><span><i class="sw" style="background:var(--need)"></i>Need</span><b>${money(need)} · ${pct(need / t)}</b></div>
    <div class="kv"><span><i class="sw" style="background:var(--want)"></i>Want</span><b>${money(want)} · ${pct(want / t)}</b></div>`;
}

function catRows(es, months) {
  const total = sum(es) || 1;
  const rows = db.cats.map(c => ({ c, v: sum(es.filter(e => e.cat === c.id)) }));
  const known = new Set(db.cats.map(c => c.id));
  const orphan = sum(es.filter(e => !known.has(e.cat)));
  if (orphan > 0) rows.push({ c: { id: '_', name: 'Removed categories', icon: '❔', budget: 0 }, v: orphan });
  rows.sort((a, b) => b.v - a.v);
  return rows.map(({ c, v }) => {
    const b = (+c.budget || 0) * months, r = b ? v / b : (v > 0 ? 2 : 0), s = status(r);
    return `<div class="cat-row"><span class="ic" ${tint(c.id)}>${esc(c.icon)}</span><div class="grow">
      <div class="line"><span>${esc(c.name)}</span><b>${money(v)}</b></div>
      <div class="meter"><span style="width:${b ? Math.min(100, r * 100) : 0}%;background:var(--${v > 0 ? s.cls : 'need'})"></span></div>
      <div class="sub"><span>${b ? `${pct(r)} of ${money(b, 0)}` : 'No budget'} · ${pct(v / total)} of total</span>${v > 0 && b ? `<span class="tag ${s.cls}">${s.label}</span>` : ''}</div>
    </div></div>`;
  }).join('');
}

const insight = i => `<li><span class="dot ${i.tone}" aria-hidden="true">${{ good: '✓', warn: '!', bad: '✕', info: 'i' }[i.tone]}</span><span>${i.text}</span></li>`;

function monthInsights(ym, es) {
  const out = [], total = sum(es), budget = totalBudget(), isCur = ym === thisMonth();
  const n = daysIn(ym), day = isCur ? +todayStr().slice(8) : n;
  if (budget) {
    if (total > budget) out.push({ tone: 'bad', text: `You are <b>${money(total - budget)}</b> over your monthly budget.` });
    else out.push({ tone: 'good', text: `<b>${money(budget - total)}</b> left in your budget (${pct(total / budget)} used).` });
  }
  if (isCur && day < n && budget) {
    const proj = total / day * n;
    if (proj > budget) {
      const perDay = Math.max(0, (budget - total) / (n - day));
      out.push({ tone: 'warn', text: `At this pace you’ll spend about <b>${money(proj, 0)}</b> this month. To stay on budget, keep to <b>${money(perDay, 0)}/day</b> for the remaining ${n - day} days.` });
    } else out.push({ tone: 'good', text: `On pace for about <b>${money(proj, 0)}</b> — within budget.` });
  }
  const over = db.cats.filter(c => c.budget > 0 && sum(es.filter(e => e.cat === c.id)) > c.budget);
  if (over.length) out.push({ tone: 'bad', text: `Over budget in <b>${over.map(c => esc(c.name)).join(', ')}</b>.` });
  const byCat = db.cats.map(c => ({ c, v: sum(es.filter(e => e.cat === c.id)) })).sort((a, b) => b.v - a.v);
  if (byCat[0] && byCat[0].v > 0) out.push({ tone: 'info', text: `Biggest category: <b>${esc(byCat[0].c.name)}</b> at ${money(byCat[0].v)} (${pct(byCat[0].v / total)} of spending).` });
  const want = sum(es.filter(e => e.type === 'Want'));
  if (total > 0) out.push(want / total > 0.3
    ? { tone: 'warn', text: `Wants are <b>${pct(want / total)}</b> of your spending — above the 30% guideline. Easiest place to save.` }
    : { tone: 'good', text: `Wants are ${pct(want / total)} of spending — within the 30% guideline.` });
  const small = es.filter(e => e.amount < 10);
  if (small.length >= 5) out.push({ tone: 'info', text: `${small.length} small purchases under ${money(10, 0)} added up to <b>${money(sum(small))}</b>.` });
  const prevYm = shiftMonth(ym, -1);
  const prev = sum(inPeriod(prevYm).filter(e => +e.date.slice(8) <= day));
  if (prev > 0) {
    const ch = (total - prev) / prev;
    if (Math.abs(ch) >= 0.05) out.push({ tone: ch > 0 ? 'warn' : 'good', text: `${ch > 0 ? 'Up' : 'Down'} <b>${pct(Math.abs(ch))}</b> vs ${MONTHS_LONG[+prevYm.slice(5) - 1]}${isCur ? ' at the same point' : ''}.` });
  }
  const big = es.reduce((m, e) => e.amount > m.amount ? e : m, es[0]);
  if (big) out.push({ tone: 'info', text: `Largest purchase: <b>${esc(big.item || cat(big.cat).name)}</b> (${money(big.amount)}) on ${dayLabel(big.date)}.` });
  return out;
}

/* ---- year dashboard ---- */
views.year = () => {
  const y = ui.year, es = inPeriod(String(y)), total = sum(es), budget = totalBudget();
  const head = `<div class="switcher"><button class="icon-btn" data-act="y-prev" aria-label="Previous year">‹</button><h1>${y}</h1><button class="icon-btn" data-act="y-next" aria-label="Next year" ${y >= thisYear() ? 'disabled' : ''}>›</button></div>`;
  if (!es.length) return head + emptyState(`No spending logged in ${y} yet.`);
  const months = Array.from({ length: 12 }, (_, i) => `${y}-${pad(i + 1)}`);
  const per = months.map(m => { const me = es.filter(e => e.date.startsWith(m)); const t = sum(me); const w = sum(me.filter(e => e.type === 'Want')); return { m, t, need: t - w, want: w, n: me.length }; });
  const active = per.filter(p => p.n > 0);
  const nMonths = y === thisYear() ? +thisMonth().slice(5) : (active.length ? +active[active.length - 1].m.slice(5) - +active[0].m.slice(5) + 1 : 12);
  const firstM = active.length ? +active[0].m.slice(5) : 1;
  const counted = y === thisYear() ? nMonths - firstM + 1 : nMonths;
  const avg = total / Math.max(1, counted);
  const income = db.settings.income * counted, saved = income - total;
  const want = sum(es.filter(e => e.type === 'Want'));
  return `${head}
  <div class="grid">
    <div class="card hero alt span">
      ${art()}
      <div class="label">Spent in ${y}</div>
      <div class="big">${money(total)}</div>
      <div class="sub">over ${counted} month${counted > 1 ? 's' : ''} · ${es.length} purchases</div>
      <div class="stats">
        <div class="stat"><div class="k">Avg / month</div><div class="v">${money(avg, 0)}</div></div>
        <div class="stat"><div class="k">Saved (est.)</div><div class="v">${money(saved, 0)}</div></div>
        <div class="stat"><div class="k">Savings rate</div><div class="v">${income ? pct(saved / income) : '—'}</div></div>
      </div>
    </div>
    <div class="card span"><h2>Monthly spending</h2>${yearChart(per, budget)}</div>
    <div>
      <div class="section-title"><span>Insights</span></div>
      <div class="card"><ul class="insights">${yearInsights(y, per, es, counted, saved, income).map(insight).join('')}</ul></div>
      <div class="section-title"><span>Need vs Want</span></div>
      <div class="card">${needWant(total - want, want)}</div>
    </div>
    <div>
      <div class="section-title"><span>Categories</span><span>vs ${counted}-month budget</span></div>
      <div class="card" style="padding-top:6px;padding-bottom:6px">${catRows(es, counted)}</div>
    </div>
  </div>
  <div class="section-title"><span>Months</span></div>
  <div class="list">${per.filter(p => p.n > 0 || p.m <= thisMonth()).filter(p => +p.m.slice(5) >= firstM).map(p => {
    const s = status(budget ? p.t / budget : 0);
    return `<button class="cell" data-act="goto-month" data-m="${p.m}"><span class="grow">${MONTHS_LONG[+p.m.slice(5) - 1]}</span>
      <span class="tag ${p.n ? s.cls : ''}" style="min-width:86px;justify-content:flex-end">${p.n ? s.label : ''}</span>
      <span style="font-weight:600;font-variant-numeric:tabular-nums;min-width:96px;text-align:right">${money(p.t, 0)}</span><span class="muted">›</span></button>`;
  }).join('')}</div>`;
};

function yearChart(per, budget) {
  const max = niceMax(Math.max(budget, ...per.map(p => p.t)));
  const bars = per.map(p => {
    const tip = `<b>${MONTHS_LONG[+p.m.slice(5) - 1]}</b> · ${money(p.t)}<br>Need ${money(p.need)} · Want ${money(p.want)}`;
    return `<div class="b${p.n ? '' : ' off'}" data-tip="${esc(tip)}" data-act="goto-month" data-m="${p.m}">
      ${p.want > 0 ? `<i class="want" style="height:${p.want / max * 100}%"></i>` : ''}${p.need > 0 ? `<i style="height:${p.need / max * 100}%"></i>` : ''}</div>`;
  }).join('');
  return `<div class="chart"><div class="bars year">
      <div class="gl" style="top:0"><span>${money(max, 0)}</span></div>
      ${budget ? `<div class="gl ref" style="bottom:${budget / max * 100}%"><span>budget ${money(budget, 0)}</span></div>` : ''}
      ${bars}</div>
    <div class="xl">${per.map(p => `<span>${MONTHS[+p.m.slice(5) - 1][0]}</span>`).join('')}</div>
    <div class="legend"><span><i style="background:var(--need)"></i>Need</span><span><i style="background:var(--want)"></i>Want</span><span>– – Monthly budget</span></div></div>`;
}

function yearInsights(y, per, es, counted, saved, income) {
  const out = [], total = sum(es), budget = totalBudget(), active = per.filter(p => p.n);
  const hi = active.reduce((a, b) => b.t > a.t ? b : a, active[0]);
  const complete = active.filter(p => p.m !== thisMonth());
  const lo = (complete.length ? complete : active).reduce((a, b) => b.t < a.t ? b : a, (complete.length ? complete : active)[0]);
  const overMonths = active.filter(p => budget && p.t > budget);
  if (income) {
    const goal = db.settings.goal;
    out.push(saved / income >= goal
      ? { tone: 'good', text: `Estimated savings <b>${money(saved, 0)}</b> (${pct(saved / income)} of income) — meeting your ${pct(goal)} goal.` }
      : { tone: 'warn', text: `Estimated savings <b>${money(saved, 0)}</b> (${pct(saved / income)} of income) — below your ${pct(goal)} goal.` });
  }
  if (active.length > 1) out.push({ tone: 'info', text: `Highest month: <b>${MONTHS_LONG[+hi.m.slice(5) - 1]}</b> (${money(hi.t, 0)}). Lowest: <b>${MONTHS_LONG[+lo.m.slice(5) - 1]}</b> (${money(lo.t, 0)}).` });
  if (budget) out.push(overMonths.length
    ? { tone: 'bad', text: `Over budget in <b>${overMonths.length}</b> of ${active.length} month${active.length > 1 ? 's' : ''}: ${overMonths.map(p => MONTHS[+p.m.slice(5) - 1]).join(', ')}.` }
    : { tone: 'good', text: `Stayed within budget every month so far.` });
  const byCat = db.cats.map(c => ({ c, v: sum(es.filter(e => e.cat === c.id)) })).sort((a, b) => b.v - a.v);
  if (byCat[0].v > 0) out.push({ tone: 'info', text: `<b>${esc(byCat[0].c.name)}</b> is your biggest category: ${money(byCat[0].v, 0)} (${pct(byCat[0].v / total)}), about ${money(byCat[0].v / counted, 0)}/month.` });
  const want = sum(es.filter(e => e.type === 'Want'));
  out.push({ tone: want / total > 0.3 ? 'warn' : 'good', text: `Wants totalled <b>${money(want, 0)}</b> (${pct(want / total)}). Cutting them by a quarter would save about ${money(want / 4, 0)}.` });
  const items = new Map(); es.forEach(e => { if (e.item) { const k = e.item.trim().toLowerCase(); const m = items.get(k) || { name: e.item, n: 0, v: 0 }; m.n++; m.v += e.amount; items.set(k, m); } });
  const top = [...items.values()].sort((a, b) => b.v - a.v)[0];
  if (top && top.n >= 3) out.push({ tone: 'info', text: `Most-spent item: <b>${esc(top.name)}</b> — ${top.n}× for ${money(top.v, 0)} in total.` });
  return out;
}

function emptyState(msg) {
  return `<div class="card empty" style="padding:0"><div class="scene">${scene()}</div><p>${esc(msg)}</p><button class="btn" data-act="goto-today">Add spending <span class="arrow">→</span></button></div>`;
}

/* ---- first-launch welcome ---- */
views.welcome = () => `
  <div class="welcome">
    <div class="scene">${scene()}</div>
    <div class="shade"></div>
    <div class="logo">Daily Spend ✦</div>
    <div class="copy">
      <h1>Know where every ringgit goes</h1>
      <p>Log what you spend in seconds, then see clear monthly and yearly insights. Your data stays private on this device.</p>
      <button class="btn light" data-act="start">Let’s go <span class="arrow">→</span></button>
    </div>
  </div>`;

/* ---- settings ---- */
views.settings = () => {
  const s = db.settings, last = s.lastBackup ? new Date(s.lastBackup).toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Never';
  const used = new Set(db.entries.map(e => e.cat));
  return `
    <h1 class="page-title">Settings</h1>
    <div class="section-title"><span>You & money</span></div>
    <div class="list">
      <div class="cell"><label for="s-name">Your name</label><input id="s-name" data-set="name" maxlength="20" placeholder="For the greeting" value="${esc(s.name || '')}" autocomplete="given-name"></div>
      <div class="cell"><label for="s-income">Monthly income</label><input id="s-income" data-set="income" inputmode="decimal" value="${s.income}"></div>
      <div class="cell"><label for="s-goal">Savings goal (%)</label><input id="s-goal" data-set="goal" inputmode="numeric" value="${Math.round(s.goal * 100)}"></div>
      <div class="cell"><label for="s-cur">Currency</label><input id="s-cur" data-set="currency" maxlength="4" value="${esc(s.currency)}"></div>
    </div>
    <p class="footnote">Income is used to estimate how much you saved.</p>

    <div class="section-title"><span>Categories & monthly budgets</span><span>${money(totalBudget(), 0)}</span></div>
    <div class="list">
      ${db.cats.map((c, i) => `<div class="cell budget-cell">
        <input class="emoji" ${tint(c.id)} data-cat="${i}" data-f="icon" value="${esc(c.icon)}" maxlength="4" aria-label="Icon">
        <input class="name" data-cat="${i}" data-f="name" value="${esc(c.name)}" maxlength="28" aria-label="Category name">
        <input class="money" data-cat="${i}" data-f="budget" inputmode="decimal" value="${c.budget}" aria-label="Monthly budget for ${esc(c.name)}">
        ${used.has(c.id) ? '' : `<button class="del" data-act="del-cat" data-i="${i}" aria-label="Remove ${esc(c.name)}">⊖</button>`}
      </div>`).join('')}
      <button class="cell" data-act="add-cat" style="color:var(--accent)">＋ Add category</button>
    </div>
    <p class="footnote">Categories that already have spending can be renamed but not removed.</p>

    <div class="section-title"><span>Backup</span><span>Last: ${last}</span></div>
    <div class="list">
      <button class="cell" data-act="export" style="color:var(--accent)">Back up data (.json)</button>
      <button class="cell" data-act="import" style="color:var(--accent)">Restore / merge from backup…</button>
      <button class="cell" data-act="csv" style="color:var(--accent)">Export for Excel (.csv)</button>
    </div>
    <p class="footnote">Your spending is stored <b>only on this device</b>, never online. Back up regularly. To move data between your phone and laptop, back up on one and “Restore / merge” on the other — entries are combined, not duplicated.</p>

    <div class="section-title"><span>Install</span></div>
    <div class="card install">
      <b>iPhone:</b> open in Safari → Share → <i>Add to Home Screen</i>.<br>
      <b>Android:</b> Chrome menu ⋮ → <i>Install app</i>.<br>
      <b>Laptop:</b> Chrome/Edge address bar → install icon.<br>
      <span class="muted">Installed, it opens full-screen and works offline.</span>
    </div>

    <div class="list"><button class="cell" data-act="erase" style="color:var(--bad);justify-content:center">Erase all data</button></div>
    <p class="footnote" style="text-align:center">Daily Spend ${VERSION} · ${db.entries.length} entries stored</p>
  `;
};

/* ---------------- rendering ---------------- */
function render(scrollTop = false) {
  hideTip();
  document.querySelectorAll('.tabbar button').forEach(b => {
    const on = b.dataset.tab === (ui.tab === 'edit' ? '' : ui.tab);
    b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'page' : 'false');
  });
  document.body.classList.toggle('no-nav', ui.tab === 'welcome');
  $('#view').innerHTML = views[ui.tab]();
  if (scrollTop) window.scrollTo(0, 0);
}
function go(tab) {
  if (tab === 'today' && ui.tab !== 'today') ui.form = freshForm();
  ui.tab = tab; render(true);
}

/* ---------------- form handling ---------------- */
function readForm() {
  const f = ui.form;
  ['amount', 'item', 'date', 'note'].forEach(k => { const el = $('#f-' + k); if (el) f[k] = el.value; });
  return f;
}
function saveEntry() {
  const f = readForm();
  const amount = Math.round(parseFloat(String(f.amount).replace(/[^0-9.]/g, '')) * 100) / 100;
  if (!(amount > 0) || amount > 1e7) { toast('Enter an amount'); $('#f-amount').focus(); return; }
  if (!f.cat) { toast('Pick a category'); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.date)) { toast('Pick a date'); return; }
  const data = { date: f.date, amount, item: f.item.trim().slice(0, 60), cat: f.cat, type: f.type, pay: f.pay, note: f.note.trim().slice(0, 120) };
  if (ui.tab === 'edit') {
    Object.assign(db.entries.find(e => e.id === ui.editId), data);
    save(); toast('Saved'); ui.tab = ui.back; ui.editId = null; render();
  } else {
    db.entries.push({ id: uid(), ts: Date.now(), ...data });
    save(); toast(`Added ${money(amount)}`);
    ui.form = freshForm(); ui.form.pay = data.pay; ui.form.date = data.date;
    render();
  }
}

/* ---------------- backup ---------------- */
async function shareOrDownload(name, text, type) {
  const blob = new Blob([text], { type });
  const file = new File([blob], name, { type });
  if (navigator.canShare && /iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return true; } catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return true;
}
async function exportJSON() {
  const ok = await shareOrDownload(`daily-spend-backup-${todayStr()}.json`, JSON.stringify({ app: 'daily-spend', version: VERSION, exported: new Date().toISOString(), ...db }, null, 1), 'application/json');
  if (ok) { db.settings.lastBackup = Date.now(); save(); toast('Backup saved'); render(); }
}
function exportCSV() {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = [['Date', 'Item', 'Category', 'Amount', 'Need/Want', 'Payment', 'Note'].join(',')]
    .concat([...db.entries].sort((a, b) => a.date.localeCompare(b.date)).map(e => [e.date, q(e.item), q(cat(e.cat).name), e.amount.toFixed(2), e.type, q(e.pay), q(e.note)].join(',')));
  shareOrDownload(`daily-spend-${todayStr()}.csv`, '﻿' + rows.join('\r\n'), 'text/csv');
}
function importJSON(file) {
  const r = new FileReader();
  r.onload = () => {
    let data;
    try { data = JSON.parse(r.result); } catch { toast('That file isn’t a valid backup'); return; }
    if (!data || !Array.isArray(data.entries)) { toast('That file isn’t a Daily Spend backup'); return; }
    const incoming = data.entries.filter(validEntry);
    const have = new Set(db.entries.map(e => e.id));
    const fresh = incoming.filter(e => !have.has(e.id));
    if (!confirm(`Backup has ${incoming.length} entries. Add ${fresh.length} new ones to this device?`)) return;
    db.entries.push(...fresh.map(e => ({ id: e.id, ts: e.ts || 0, date: e.date, amount: Math.round(e.amount * 100) / 100, item: String(e.item || '').slice(0, 60), cat: String(e.cat || 'other'), type: e.type === 'Want' ? 'Want' : 'Need', pay: String(e.pay || ''), note: String(e.note || '').slice(0, 120) })));
    if (Array.isArray(data.cats)) {
      const ids = new Set(db.cats.map(c => c.id));
      data.cats.forEach(c => { if (c && typeof c.id === 'string' && !ids.has(c.id)) db.cats.push({ id: c.id, name: String(c.name || 'Category').slice(0, 28), icon: String(c.icon || '📦').slice(0, 4), budget: +c.budget || 0 }); });
    }
    save(); toast(`Added ${fresh.length} entries`); render();
  };
  r.readAsText(file);
}

/* ---------------- events ---------------- */
document.addEventListener('click', e => {
  const tabBtn = e.target.closest('.tabbar button');
  if (tabBtn) { go(tabBtn.dataset.tab); return; }
  const el = e.target.closest('[data-act]');
  if (!el) { if (!e.target.closest('[data-tip]')) hideTip(); return; }
  if (el.dataset.tip && !tapArmed) return;
  const act = el.dataset.act;
  switch (act) {
    case 'cat': readForm(); ui.form.cat = el.dataset.id; document.querySelectorAll('.chip').forEach(c => { const on = c === el; c.classList.toggle('on', on); c.setAttribute('aria-checked', on); }); break;
    case 'type': case 'pay': readForm(); ui.form[act] = el.dataset.v; el.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === el)); break;
    case 'pick': {
      const p = ui._picks[+el.dataset.i]; if (!p) break;
      readForm(); Object.assign(ui.form, { amount: String(p.amount), item: p.item, cat: p.cat, type: p.type, pay: p.pay });
      render(); toast('Filled in — tap Add'); break;
    }
    case 'save': saveEntry(); break;
    case 'edit': ui.back = ui.tab; ui.editId = el.dataset.id; ui.form = freshForm(db.entries.find(x => x.id === ui.editId)); ui.tab = 'edit'; render(true); break;
    case 'cancel-edit': ui.tab = ui.back; ui.editId = null; ui.form = freshForm(); render(); break;
    case 'delete':
      if (confirm('Delete this entry?')) { db.entries = db.entries.filter(x => x.id !== ui.editId); save(); toast('Deleted'); ui.tab = ui.back; ui.editId = null; ui.form = freshForm(); render(); }
      break;
    case 'm-prev': ui.month = shiftMonth(ui.month, -1); render(); break;
    case 'm-next': ui.month = shiftMonth(ui.month, 1); render(); break;
    case 'y-prev': ui.year--; render(); break;
    case 'y-next': ui.year++; render(); break;
    case 'goto-month': ui.month = el.dataset.m; ui.tab = 'month'; render(true); break;
    case 'goto-today': go('today'); break;
    case 'goto-settings': go('settings'); break;
    case 'start': db.settings.welcomed = true; save(); go('today'); break;
    case 'export': exportJSON(); break;
    case 'csv': exportCSV(); break;
    case 'import': $('#import-file').click(); break;
    case 'add-cat': db.cats.push({ id: 'c' + uid(), name: 'New category', icon: '⭐', budget: 0 }); save(); render(); break;
    case 'del-cat': db.cats.splice(+el.dataset.i, 1); save(); render(); break;
    case 'erase':
      if (confirm('Erase ALL spending data on this device? This cannot be undone.') && confirm('Are you sure? Consider backing up first.')) { localStorage.removeItem(KEY); db = load(); ui.form = freshForm(); toast('All data erased'); render(); }
      break;
  }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'import-file' && t.files[0]) { importJSON(t.files[0]); t.value = ''; return; }
  if (t.dataset.set) {
    const k = t.dataset.set, s = db.settings;
    if (k === 'income') s.income = Math.max(0, parseFloat(t.value) || 0);
    if (k === 'goal') s.goal = Math.min(100, Math.max(0, parseFloat(t.value) || 0)) / 100;
    if (k === 'currency') s.currency = t.value.trim().slice(0, 4) || 'RM';
    if (k === 'name') s.name = t.value.trim().slice(0, 20);
    save(); toast('Saved'); render();
  }
  if (t.dataset.cat !== undefined) {
    const c = db.cats[+t.dataset.cat], f = t.dataset.f;
    if (!c) return;
    if (f === 'budget') c.budget = Math.max(0, parseFloat(t.value) || 0);
    else c[f] = t.value.trim().slice(0, f === 'icon' ? 4 : 28) || c[f];
    save(); toast('Saved'); render();
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  if (e.target.id === 'f-amount') { e.preventDefault(); $('#f-item').focus(); }
  else if (e.target.id === 'f-item' || e.target.id === 'f-note') { e.preventDefault(); e.target.blur(); saveEntry(); }
});

/* tooltips: hover on desktop, tap on touch */
let tipEl = null;
function showTip(el) {
  const tip = $('#tip'); tipEl = el;
  document.querySelectorAll('.b.hot').forEach(b => b.classList.remove('hot')); el.classList.add('hot');
  tip.innerHTML = el.dataset.tip; tip.hidden = false;
  const r = el.getBoundingClientRect(), w = tip.offsetWidth;
  const x = Math.min(window.innerWidth - w / 2 - 8, Math.max(w / 2 + 8, r.left + r.width / 2));
  const bar = el.querySelector('i'); const top = bar ? bar.getBoundingClientRect().top : r.bottom - 10;
  tip.style.left = x + 'px'; tip.style.top = Math.max(top, 60) + 'px';
}
function hideTip() { const t = $('#tip'); if (t) t.hidden = true; document.querySelectorAll('.b.hot').forEach(b => b.classList.remove('hot')); tipEl = null; }
document.addEventListener('pointerover', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el) showTip(el); });
document.addEventListener('pointerout', e => { if (e.pointerType !== 'mouse') return; const el = e.target.closest('[data-tip]'); if (el && !el.contains(e.relatedTarget)) hideTip(); });
let tapArmed = true; // on touch, first tap on a bar shows its tooltip; a second tap follows its link
document.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse') { tapArmed = true; return; }
  const el = e.target.closest('[data-tip]');
  if (el) { tapArmed = tipEl === el; showTip(el); }
  else { tapArmed = true; hideTip(); }
}, { passive: true });
document.addEventListener('scroll', hideTip, { passive: true });

let toastTimer;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 1800); }

/* keep "today" correct if the app stays open past midnight, and sync between tabs */
function refresh() { if (ui.tab === 'edit') return; if (ui.tab === 'today') readForm(); db = load(); render(); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
window.addEventListener('storage', e => { if (e.key === KEY) refresh(); });

/* ---------------- start ---------------- */
ui.form = freshForm();
if (!db.settings.welcomed && !db.entries.length) ui.tab = 'welcome';
render();
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
