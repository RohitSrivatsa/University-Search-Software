{
const D = window.NSPF || { schools: [], programs: [], fields: [], xp: [] };
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : null;
const money = n => (typeof n === 'number' && n > 0) ? '$' + Math.round(n).toLocaleString('en-CA') : null;
const plural = (n, w, p = w + 's') => `${n.toLocaleString('en-CA')} ${n === 1 ? w : p}`;

const XP = {
  coop: ['Co-op', '#1f7a4d'], internship: ['Internship', '#0b6fb8'], exchange: ['Exchange', '#7a4fc9'],
  'study-abroad': ['Study abroad', '#b0428a'], 'service-learning': ['Service learning', '#d23a1f'],
  research: ['Research', '#0f8a94'], practicum: ['Practicum / placement', '#a86a00'],
  'field-school': ['Field school', '#5b7f1d'], entrepreneurship: ['Entrepreneurship', '#c2410c'],
  'work-study': ['Work-study', '#4b5563'], mentorship: ['Mentorship', '#6b7280'],
};
const xpLabel = t => XP[t]?.[0] ?? t;
const xpChip = t => `<span class="chip" style="--c:${XP[t]?.[1] ?? '#666'}"><i></i>${esc(xpLabel(t))}</span>`;
const LEVEL = { undergraduate: 'Undergraduate', graduate: 'Graduate', diploma: 'Diploma', certificate: 'Certificate' };

// Map coordinates are fixed per campus (lat, lng, city) so pins never depend on scraped values.
const CAMPUS = {
  dal: [44.637, -63.591, 'Halifax'], kings: [44.639, -63.594, 'Halifax'], smu: [44.631, -63.58, 'Halifax'],
  msvu: [44.669, -63.641, 'Halifax'], nscad: [44.648, -63.573, 'Halifax'], ast: [44.627, -63.585, 'Halifax'],
  stfx: [45.618, -61.995, 'Antigonish'], acadia: [45.088, -64.366, 'Wolfville'], cbu: [46.168, -60.093, 'Sydney'],
  usainteanne: [44.334, -66.118, 'Church Point'],
};
const EXTRA_PINS = [{ city: 'Truro', lat: 45.374, lng: -63.262, ids: ['dal'], note: 'Dal Agricultural Campus' }];

const S = Object.fromEntries(D.schools.map(s => [s.id, s]));
const short = id => S[id]?.shortName || S[id]?.name || id;
const cityOf = id => CAMPUS[id]?.[2] || S[id]?.city || 'Other';

const credKind = c => {
  const u = String(c).replace(/\./g, '').trim();
  if (/minor/i.test(u)) return 'Minor';
  if (/certificate|\bcert\b/i.test(u)) return 'Certificate';
  if (/diploma/i.test(u)) return 'Diploma';
  if (/^(phd|edd|dmin|dphil|dsc|doctor)/i.test(u)) return 'Doctorate';
  if (/^(md|dds|dmd|jd|pharmd)\b/i.test(u)) return 'Professional';
  if (/^(m|llm)|master/i.test(u)) return 'Master’s';
  if (/^b|bachelor|honours/i.test(u)) return 'Bachelor’s';
  return 'Other';
};
const KINDS = ['Bachelor’s', 'Master’s', 'Doctorate', 'Professional', 'Diploma', 'Certificate', 'Minor', 'Other'];
const OPTS = ['Honours', 'Major', 'Minor', 'Thesis', 'Course-based', 'Project-based', 'Online', 'Part-time'];

const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const SYN = { cs: 'computer science', compsci: 'computer science', comp: 'computer', bio: 'biology', psych: 'psychology', econ: 'economics', commerce: 'business', bcomm: 'business', nurse: 'nursing', teacher: 'education', teaching: 'education', med: 'medicine', doctor: 'medicine', engineer: 'engineering', ai: 'artificial intelligence', ml: 'machine learning', it: 'information technology', polisci: 'political science', env: 'environmental', chem: 'chemistry', phys: 'physics', math: 'mathematics', maths: 'mathematics', stats: 'statistics', kin: 'kinesiology', 'co-op': 'coop', cooperative: 'coop', abroad: 'exchange', french: 'french', art: 'art', arts: 'arts' };
const stem = t => t.length > 4 && t.endsWith('s') && !t.endsWith('ss') ? t.slice(0, -1) : t;
const hasWord = (hay, t) => (' ' + hay).includes(' ' + t);

for (const p of D.programs) {
  p.kinds = [...new Set(p.credentials.map(credKind))];
  if (!p.kinds.length) p.kinds = [p.level === 'graduate' ? 'Master’s' : p.level === 'diploma' ? 'Diploma' : p.level === 'certificate' ? 'Certificate' : 'Bachelor’s'];
  p.opts = OPTS.filter(o => p.options.some(x => norm(x).includes(norm(o))));
  p._n = norm(p.name);
  p._k = norm([...p.keywords, ...p.credentials, ...p.kinds, ...p.experiential.map(xpLabel), p.experiential.join(' '), LEVEL[p.level], p.level === 'graduate' ? 'masters grad' : ''].join(' '));
  p._f = norm(`${p.field} ${p.faculty ?? ''}`);
  const s = S[p.school] || {};
  p._s = norm(`${s.name} ${s.shortName} ${cityOf(p.school)} ${s.language ?? ''}`);
  p._d = norm(p.description);
}

// ---------- state ----------
const st = { q: '', level: new Set(), field: new Set(), school: new Set(), city: new Set(), xp: new Set(), kind: new Set(), opt: new Set(), maxT: 0, sort: 'rel', limit: 30, moreF: {} };
let cmp = [];
try { cmp = JSON.parse(localStorage.getItem('nspf-compare') || '[]').filter(id => D.programs.some(p => p.id === id)); } catch { cmp = []; }
const saveCmp = () => { try { localStorage.setItem('nspf-compare', JSON.stringify(cmp)); } catch {} const b = $('#cmpCount'); b.hidden = !cmp.length; b.textContent = cmp.length; };
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), 2200); };
const toggleCmp = id => {
  if (cmp.includes(id)) cmp = cmp.filter(x => x !== id);
  else if (cmp.length >= 4) { toast('You can compare up to 4 programs. Remove one first.'); return; }
  else { cmp.push(id); toast('Added to compare'); }
  saveCmp();
  document.querySelectorAll(`[data-cmp="${CSS.escape(id)}"]`).forEach(b => { b.classList.toggle('on', cmp.includes(id)); b.textContent = cmp.includes(id) ? 'In compare ✓' : 'Compare'; b.setAttribute('aria-pressed', cmp.includes(id)); });
};

// ---------- search ----------
function tokens(q) {
  let n = norm(q);
  for (const [k, v] of Object.entries(SYN)) n = n.replace(new RegExp(`(^| )${k.replace('-', ' ')}( |$)`, 'g'), `$1${v}$2`);
  return { phrase: n, toks: n.split(' ').filter(Boolean).map(stem) };
}
function score(p, { phrase, toks }) {
  if (!toks.length) return 1;
  let s = 0;
  for (const t of toks) {
    let b = 0;
    if (hasWord(p._n, t)) b = 12; else if (t.length > 3 && p._n.includes(t)) b = 6;
    if (hasWord(p._k, t)) b = Math.max(b, 8);
    if (hasWord(p._s, t)) b = Math.max(b, 5);
    if (hasWord(p._f, t)) b = Math.max(b, 4);
    if (hasWord(p._d, t)) b = Math.max(b, 2);
    if (!b) return 0;
    s += b;
  }
  if (phrase && p._n.includes(phrase)) s += 20;
  if (p._n === phrase) s += 25;
  return s;
}
const tuitionOf = id => S[id]?.tuition?.domesticUndergrad;
const pass = (p, skip) =>
  (skip === 'level' || !st.level.size || st.level.has(p.level)) &&
  (skip === 'field' || !st.field.size || st.field.has(p.field)) &&
  (skip === 'school' || !st.school.size || st.school.has(p.school)) &&
  (skip === 'city' || !st.city.size || st.city.has(cityOf(p.school))) &&
  (skip === 'xp' || ![...st.xp].some(x => !p.experiential.includes(x))) &&
  (skip === 'kind' || !st.kind.size || p.kinds.some(k => st.kind.has(k))) &&
  (skip === 'opt' || ![...st.opt].some(o => !p.opts.includes(o))) &&
  (skip === 'maxT' || !st.maxT || !(tuitionOf(p.school) > st.maxT));

function run() {
  const tq = tokens(st.q);
  const scored = [];
  for (const p of D.programs) { const s = score(p, tq); if (s) scored.push([p, s]); }
  const res = scored.filter(([p]) => pass(p));
  const by = {
    rel: (a, b) => b[1] - a[1] || a[0].name.localeCompare(b[0].name),
    name: (a, b) => a[0].name.localeCompare(b[0].name) || short(a[0].school).localeCompare(short(b[0].school)),
    school: (a, b) => short(a[0].school).localeCompare(short(b[0].school)) || a[0].name.localeCompare(b[0].name),
    tuition: (a, b) => (tuitionOf(a[0].school) ?? 1e9) - (tuitionOf(b[0].school) ?? 1e9),
  };
  res.sort(by[st.sort] || by.rel);
  return { scored, res: res.map(r => r[0]) };
}

// ---------- map ----------
const COAST = [
  [[-64.3,45.86],[-64.05,45.98],[-63.8,45.9],[-63.55,45.82],[-63.3,45.75],[-63.05,45.73],[-62.75,45.7],[-62.5,45.65],[-62.2,45.68],[-61.95,45.89],[-61.85,45.75],[-61.7,45.68],[-61.45,45.67],[-61.38,45.58],[-61.45,45.42],[-61.15,45.35],[-60.98,45.31],[-61.3,45.22],[-61.7,45.12],[-62.1,45.0],[-62.55,44.88],[-63.0,44.76],[-63.4,44.62],[-63.55,44.47],[-63.8,44.47],[-64.05,44.5],[-64.25,44.4],[-64.45,44.2],[-64.7,44.02],[-64.95,43.9],[-65.25,43.72],[-65.5,43.55],[-65.62,43.42],[-65.8,43.58],[-66.05,43.75],[-66.17,43.92],[-66.2,44.1],[-66.13,44.3],[-65.95,44.47],[-65.8,44.6],[-65.6,44.73],[-65.35,44.88],[-65.05,45.05],[-64.7,45.2],[-64.42,45.3],[-64.4,45.12],[-64.25,45.03],[-64.05,45.07],[-63.8,45.28],[-63.3,45.34],[-63.62,45.4],[-64.0,45.4],[-64.35,45.38],[-64.7,45.32],[-64.96,45.35],[-64.75,45.5],[-64.5,45.68],[-64.3,45.86]],
  [[-61.42,45.63],[-61.5,45.92],[-61.35,46.22],[-61.1,46.55],[-60.8,46.85],[-60.45,47.03],[-60.3,46.85],[-60.35,46.62],[-60.45,46.45],[-60.3,46.3],[-60.05,46.25],[-59.82,46.14],[-59.95,45.9],[-60.25,45.75],[-60.6,45.62],[-60.9,45.53],[-61.2,45.55]],
];
const LAKE = [[-61.0,45.75],[-60.78,45.95],[-60.55,46.12],[-60.42,46.02],[-60.62,45.84],[-60.85,45.7]];
function pinsData() {
  const g = {};
  for (const s of D.schools) { const c = CAMPUS[s.id]; if (!c) continue; (g[c[2]] ||= { city: c[2], lat: 0, lng: 0, ids: [] }).ids.push(s.id); }
  for (const p of Object.values(g)) { p.lat = p.ids.reduce((a, id) => a + CAMPUS[id][0], 0) / p.ids.length; p.lng = p.ids.reduce((a, id) => a + CAMPUS[id][1], 0) / p.ids.length; }
  return [...Object.values(g), ...EXTRA_PINS.filter(e => e.ids.every(id => S[id]))];
}
function drawMap(box, { light = false, active = new Set(), onPick } = {}) {
  const svg = box.querySelector('svg');
  const draw = () => {
    const W = box.clientWidth, H = box.clientHeight;
    if (!W || !H) return;
    const k = Math.cos(45.2 * Math.PI / 180), x0 = -66.45, x1 = -59.7, y0 = 47.12, y1 = 43.3;
    const sc = Math.min(W / ((x1 - x0) * k), H / (y0 - y1)) * 0.98;
    const ox = (W - (x1 - x0) * k * sc) / 2, oy = (H - (y0 - y1) * sc) / 2;
    const P = ([lng, lat]) => [ox + (lng - x0) * k * sc, oy + (y0 - lat) * sc];
    const path = pts => 'M' + pts.map(p => P(p).map(v => v.toFixed(1)).join(',')).join('L') + 'Z';
    let g = '';
    for (let lat = 44; lat <= 47; lat++) { const [, y] = P([0, lat]); g += `<line class="grid" x1="0" x2="${W}" y1="${y}" y2="${y}"/>`; }
    for (let lng = -66; lng <= -60; lng += 2) { const [x] = P([lng, 0]); g += `<line class="grid" y1="0" y2="${H}" x1="${x}" x2="${x}"/>`; }
    let land = COAST.map(c => `<path class="land" d="${path(c)}"/>`).join('') + `<path class="lake" d="${path(LAKE)}"/>`;
    const pins = pinsData().map((p, i) => {
      const [x, y] = P([p.lng, p.lat]);
      const r = p.ids.length > 1 ? 13 : 8;
      const right = p.note ? false : x < W * 0.72;
      const label = p.note ? p.note : p.ids.length > 1 ? `${p.city}: ${p.ids.map(short).join(', ')}` : `${short(p.ids[0])}, ${p.city}`;
      const lab = W < 480 && p.ids.length > 1 ? `${p.city} (${p.ids.length})` : label;
      const on = active.has(p.note ? 'Truro' : p.city);
      const dy = p.note ? 4 : p.city === 'Halifax' ? 22 : 4;
      return `<g class="pin${on ? ' on' : ''}" tabindex="0" role="button" aria-pressed="${on}" data-city="${esc(p.city)}" aria-label="${esc(label)}">
        <circle class="dot" cx="${x}" cy="${y}" r="${r}"/>${p.ids.length > 1 ? `<text class="n" x="${x}" y="${y + 4}" text-anchor="middle">${p.ids.length}</text>` : ''}
        <text x="${right ? x + r + 6 : x - r - 6}" y="${y + dy}" text-anchor="${right ? 'start' : 'end'}">${esc(lab)}</text></g>`;
    }).join('');
    svg.innerHTML = g + land + pins;
  };
  box.classList.toggle('light', light);
  const ro = new ResizeObserver(draw); ro.observe(box);
  if (onPick) {
    const pick = e => { const g = e.target.closest('.pin'); if (g) onPick(g.dataset.city); };
    svg.addEventListener('click', pick);
    svg.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(e); } });
  }
  return draw;
}

// ---------- search view ----------
const QUICK = ['Computer science', 'Nursing', 'Business co-op', 'Education', 'Marine biology', 'Engineering', 'Psychology', 'Music', 'Law', 'MBA', 'French'];
function viewSearch() {
  const nUG = D.programs.filter(p => p.level === 'undergraduate').length, nG = D.programs.filter(p => p.level === 'graduate').length;
  const nCoop = D.programs.filter(p => p.experiential.includes('coop')).length;
  app.innerHTML = `
  <section class="hero band"><div class="wrap">
    <div>
      <h1>Every program at every Nova Scotia university</h1>
      <p class="lede">Search one subject and see which schools teach it, which degrees they award, and where you can add co-op, internships, exchange, service learning or research.</p>
      <form class="searchbox" role="search" id="sform">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5.5 5.5"/></svg>
        <label for="q" class="skip">Search programs</label>
        <input id="q" type="search" autocomplete="off" placeholder="Try “computer science”, “nursing” or “MBA”" value="${esc(st.q)}">
        <button type="button" class="clear" id="qclear" aria-label="Clear search" ${st.q ? '' : 'hidden'}>×</button>
      </form>
      <div class="quick" aria-label="Popular searches">${QUICK.map(q => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
      <div class="stats">
        <div><b>${D.schools.length}</b><span>universities</span></div>
        <div><b>${nUG.toLocaleString('en-CA')}</b><span>undergraduate programs</span></div>
        <div><b>${nG.toLocaleString('en-CA')}</b><span>graduate programs</span></div>
        <div><b>${nCoop.toLocaleString('en-CA')}</b><span>with co-op</span></div>
      </div>
    </div>
    <div><div class="map" id="hmap"><svg role="group" aria-label="Map of Nova Scotia campuses. Select a pin to filter by city."></svg></div>
      <p class="mapnote">Select a campus on the chart to filter by city.</p></div>
  </div></section>
  <section class="band"><div class="wrap layout">
    <aside class="filters" aria-label="Filters"><details id="fdet"><summary>Filters <span id="fcount" class="muted"></span></summary><div id="fbody"></div></details></aside>
    <div id="results" aria-live="polite"></div>
  </div></section>`;
  const det = $('#fdet'); if (matchMedia('(min-width:901px)').matches) det.open = true;
  drawMapSearch();
  const q = $('#q');
  let t;
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { st.q = q.value; st.limit = 30; $('#qclear').hidden = !st.q; refresh(); }, 120); });
  $('#sform').addEventListener('submit', e => { e.preventDefault(); st.q = q.value; refresh(); $('#results').scrollIntoView({ block: 'start' }); });
  $('#qclear').addEventListener('click', () => { q.value = st.q = ''; $('#qclear').hidden = true; refresh(); q.focus(); });
  app.querySelector('.quick').addEventListener('click', e => { const b = e.target.closest('[data-q]'); if (!b) return; q.value = st.q = b.dataset.q; $('#qclear').hidden = false; st.limit = 30; refresh(); });
  refresh();
}
function drawMapSearch() { drawMap($('#hmap'), { active: st.city, onPick: c => { st.city.has(c) ? st.city.delete(c) : st.city.add(c); st.limit = 30; refresh(); drawMapSearch(); } }); }

function facet(key, label, values, labelOf = v => v, limit = 8) {
  const base = run.cache.scored.filter(([p]) => pass(p, key)).map(r => r[0]);
  const cnt = {};
  for (const p of base) {
    const vals = key === 'xp' ? p.experiential : key === 'kind' ? p.kinds : key === 'opt' ? p.opts : key === 'city' ? [cityOf(p.school)] : [p[key]];
    for (const v of new Set(vals)) cnt[v] = (cnt[v] || 0) + 1;
  }
  const set = st[key];
  let vs = values.filter(v => cnt[v] || set.has(v));
  if (key !== 'level' && key !== 'kind') vs.sort((a, b) => (cnt[b] || 0) - (cnt[a] || 0));
  const all = st.moreF[key];
  const shown = all ? vs : vs.slice(0, limit);
  if (!vs.length) return '';
  return `<div class="fgroup" data-key="${key}"><h3>${label}</h3>${shown.map(v => `<label class="${cnt[v] ? '' : 'zero'}"><input type="checkbox" value="${esc(v)}" ${set.has(v) ? 'checked' : ''}>${esc(labelOf(v))}<span class="n">${cnt[v] || 0}</span></label>`).join('')}
    ${vs.length > limit ? `<button type="button" class="more" data-more="${key}">${all ? 'Show fewer' : `Show all ${vs.length}`}</button>` : ''}</div>`;
}
const activeCount = () => ['level', 'field', 'school', 'city', 'xp', 'kind', 'opt'].reduce((a, k) => a + st[k].size, 0) + (st.maxT ? 1 : 0);
function renderFilters() {
  const tvals = D.schools.map(s => s.tuition?.domesticUndergrad).filter(n => n > 0);
  const tmin = Math.floor(Math.min(...tvals, 6000) / 500) * 500, tmax = Math.ceil(Math.max(...tvals, 12000) / 500) * 500;
  $('#fbody').innerHTML = `
    <div class="resethead"><h3>Refine</h3>${activeCount() ? '<button type="button" class="linkbtn" id="freset">Clear all</button>' : ''}</div>
    ${facet('level', 'Level of study', Object.keys(LEVEL), v => LEVEL[v])}
    ${facet('xp', 'Experiential learning', Object.keys(XP), xpLabel, 11)}
    ${facet('kind', 'Credential', KINDS)}
    ${facet('field', 'Field of study', D.fields, v => v, 6)}
    ${facet('school', 'University', D.schools.map(s => s.id), short, 10)}
    ${facet('city', 'City', [...new Set(D.schools.map(s => cityOf(s.id)))])}
    ${facet('opt', 'Program format', OPTS)}
    ${tvals.length ? `<div class="fgroup"><h3>Max domestic tuition</h3><label for="maxT" style="display:block">${st.maxT ? `Up to <b>${money(st.maxT)}</b> a year` : 'Any amount'}</label>
      <input type="range" id="maxT" min="${tmin}" max="${tmax}" step="250" value="${st.maxT || tmax}" aria-describedby="maxTn"><p id="maxTn" class="muted" style="font-size:13px">Typical full-time undergraduate tuition at each school.</p></div>` : ''}`;
  $('#fcount').textContent = activeCount() ? `(${activeCount()} on)` : '';
}
function bindFilters() {
  const fb = $('#fbody');
  fb.addEventListener('change', e => {
    const g = e.target.closest('.fgroup[data-key]');
    if (g && e.target.type === 'checkbox') { const s = st[g.dataset.key]; e.target.checked ? s.add(e.target.value) : s.delete(e.target.value); st.limit = 30; refresh(); if (g.dataset.key === 'city') drawMapSearch(); }
  });
  fb.addEventListener('input', e => { if (e.target.id === 'maxT') { const v = +e.target.value; st.maxT = v >= +e.target.max ? 0 : v; e.target.previousElementSibling.innerHTML = st.maxT ? `Up to <b>${money(st.maxT)}</b> a year` : 'Any amount'; clearTimeout(bindFilters.t); bindFilters.t = setTimeout(() => { refresh(true); }, 150); } });
  fb.addEventListener('click', e => {
    if (e.target.id === 'freset') { clearFilters(); refresh(); drawMapSearch(); }
    const m = e.target.closest('[data-more]'); if (m) { st.moreF[m.dataset.more] = !st.moreF[m.dataset.more]; renderFilters(); }
  });
}
const clearFilters = () => { for (const k of ['level', 'field', 'school', 'city', 'xp', 'kind', 'opt']) st[k].clear(); st.maxT = 0; };

function refresh(keepFilters) {
  run.cache = run();
  if (!keepFilters || !$('#fbody').childElementCount) renderFilters();
  if (!refresh.bound) { bindFilters(); refresh.bound = true; }
  renderResults(run.cache.res);
}
function chipsActive() {
  const out = [];
  const add = (k, v, l) => out.push(`<button type="button" data-rm="${k}" data-v="${esc(v)}">${esc(l)}</button>`);
  st.level.forEach(v => add('level', v, LEVEL[v])); st.xp.forEach(v => add('xp', v, xpLabel(v))); st.kind.forEach(v => add('kind', v, v));
  st.field.forEach(v => add('field', v, v)); st.school.forEach(v => add('school', v, short(v))); st.city.forEach(v => add('city', v, v)); st.opt.forEach(v => add('opt', v, v));
  if (st.maxT) add('maxT', '', `Tuition ≤ ${money(st.maxT)}`);
  return out.length ? `<div class="activef" aria-label="Active filters">${out.join('')}</div>` : '';
}
function matrix(res) {
  if (!st.q && !activeCount()) return '';
  const ids = [...new Set(res.map(p => p.school))].sort((a, b) => short(a).localeCompare(short(b)));
  if (!ids.length) return '';
  const cols = [['Bachelor’s', p => p.kinds.includes('Bachelor’s')], ['Master’s', p => p.kinds.includes('Master’s')], ['PhD', p => p.kinds.includes('Doctorate')], ['Diploma / cert.', p => p.kinds.some(k => k === 'Diploma' || k === 'Certificate')]];
  const xps = ['coop', 'internship', 'exchange', 'service-learning', 'research'];
  const rows = ids.map(id => {
    const ps = res.filter(p => p.school === id), sx = new Set((S[id].experiential || []).map(e => e.type));
    return `<tr><td><button type="button" data-only="${esc(id)}" title="Show only ${esc(short(id))}">${esc(short(id))}</button> <span class="muted">${ps.length}</span></td>
      ${cols.map(([, f]) => `<td>${ps.some(f) ? '<span class="yes" title="Offered"></span>' : '<span class="no" aria-label="No"></span>'}</td>`).join('')}
      ${xps.map(x => ps.some(p => p.experiential.includes(x)) ? '<td><span class="yes x" title="In these programs"></span></td>' : sx.has(x) ? `<td><span class="yes x" style="background:none;border:2px solid var(--kelp)" title="Offered university-wide"></span></td>` : '<td><span class="no"></span></td>').join('')}</tr>`;
  }).join('');
  const what = st.q ? `“${esc(st.q.trim())}”` : 'these filters';
  return `<div class="matrix"><div class="mh"><h3>${esc(plural(ids.length, 'university', 'universities'))} offer ${what}</h3><p>Filled dot: offered in the matching programs. Ring: available university-wide, check with the department.</p></div>
    <div class="scroll"><table><thead><tr><th>University</th>${cols.map(c => `<th>${c[0]}</th>`).join('')}${xps.map(x => `<th>${xpLabel(x)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div></div>`;
}
function progCard(p) {
  const s = S[p.school], on = cmp.includes(p.id);
  return `<article class="prog">
    <div><h3><button type="button" data-open="${esc(p.id)}">${esc(p.name)}</button><span class="lvl ${p.level}">${esc(LEVEL[p.level])}</span></h3>
      <p class="where"><a href="#school-${esc(p.school)}">${esc(s.name)}</a> · ${esc(cityOf(p.school))}${p.duration ? ` · ${esc(p.duration)}` : ''}</p></div>
    <div class="act"><button type="button" class="btn${on ? ' on' : ''}" data-cmp="${esc(p.id)}" aria-pressed="${on}">${on ? 'In compare ✓' : 'Compare'}</button></div>
    ${p.description ? `<p class="desc">${esc(p.description)}</p>` : ''}
    <div class="tags">${p.credentials.map(c => `<span class="chip cred">${esc(c)}</span>`).join('')}${p.experiential.map(xpChip).join('')}</div>
  </article>`;
}
function renderResults(res) {
  const box = $('#results');
  const nS = new Set(res.map(p => p.school)).size;
  box.innerHTML = `
    <div class="resbar"><h2>${res.length ? `${plural(res.length, 'program')} at ${plural(nS, 'university', 'universities')}` : 'No programs match'}</h2>
      <label class="nowrap"><span class="muted" style="font-size:14px">Sort </span><select id="sort">
        ${[['rel', 'Best match'], ['name', 'Program A–Z'], ['school', 'University A–Z'], ['tuition', 'Lowest tuition']].map(([v, l]) => `<option value="${v}" ${st.sort === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    ${chipsActive()}
    ${matrix(res)}
    ${res.length ? `<div class="plist">${res.slice(0, st.limit).map(progCard).join('')}</div>
      ${res.length > st.limit ? `<div class="showmore"><button type="button" class="btn big" id="more">Show ${Math.min(30, res.length - st.limit)} more of ${res.length - st.limit}</button></div>` : ''}`
    : `<div class="empty"><h3>Nothing matches yet</h3><p>Try a broader word (“biology” instead of “marine biology”), or clear some filters.</p>${activeCount() ? '<p><button type="button" class="btn" id="clearAll">Clear filters</button></p>' : ''}</div>`}`;
}

// ---------- program sheet ----------
function openProgram(id) {
  const p = D.programs.find(x => x.id === id); if (!p) return;
  const s = S[p.school], on = cmp.includes(p.id), u = safeUrl(p.url);
  const sx = s.experiential || [];
  const progX = p.experiential.map(t => { const e = sx.find(e => e.type === t); return `<div class="xpitem" style="--c:${XP[t][1]}"><b>${esc(xpLabel(t))}</b>${e ? `<p>${esc(e.description)}</p>` : ''}</div>`; }).join('');
  const other = [...new Set(sx.map(e => e.type).filter(t => !p.experiential.includes(t)))];
  const t = s.tuition || {};
  const sh = $('#sheet');
  sh.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-labelledby="shT">
    <button type="button" class="close" data-close aria-label="Close">×</button>
    <p class="muted"><a href="#school-${esc(s.id)}" data-close>${esc(s.name)}</a> · ${esc(cityOf(s.id))}</p>
    <h2 id="shT">${esc(p.name)} <span class="lvl ${p.level}">${esc(LEVEL[p.level])}</span></h2>
    <div class="row" style="margin-top:10px">${p.credentials.map(c => `<span class="chip cred">${esc(c)}</span>`).join('')}</div>
    ${p.description ? `<p style="margin-top:16px">${esc(p.description)}</p>` : ''}
    <dl class="kv">
      ${p.faculty ? `<dt>Faculty</dt><dd>${esc(p.faculty)}</dd>` : ''}
      <dt>Field</dt><dd>${esc(p.field)}</dd>
      ${p.duration ? `<dt>Length</dt><dd>${esc(p.duration)}</dd>` : ''}
      ${p.options.length ? `<dt>Options</dt><dd>${esc(p.options.join(', '))}</dd>` : ''}
      <dt>Admission</dt><dd>${esc(p.admission || (p.level === 'graduate' ? s.admissions?.gradMinimum : s.admissions?.undergradMinimum) || 'See the official program page')}${!p.admission && (s.admissions?.gradMinimum || s.admissions?.undergradMinimum) ? ' <span class="muted">(university-wide minimum)</span>' : ''}</dd>
      ${s.admissions?.englishRequirement ? `<dt>English</dt><dd>${esc(s.admissions.englishRequirement)}</dd>` : ''}
      <dt>Tuition</dt><dd>${!(t.domesticUndergrad || t.internationalUndergrad || t.domesticGrad || t.internationalGrad) ? `Not published here${safeUrl(t.url) ? ` · <a href="${esc(t.url)}" target="_blank" rel="noopener">fees page ↗</a>` : ''}` : p.level === 'graduate' && (t.domesticGrad || t.internationalGrad) ? `${money(t.domesticGrad) ?? '—'} domestic · ${money(t.internationalGrad) ?? '—'} international` : `${money(t.domesticUndergrad) ?? '—'} domestic · ${money(t.internationalUndergrad) ?? '—'} international`} ${t.domesticUndergrad || t.internationalUndergrad || t.domesticGrad || t.internationalGrad ? `<span class="muted">a year, typical${t.year ? `, ${esc(t.year)}` : ''}</span>` : ''}</dd>
    </dl>
    ${progX ? `<h3>Experiential learning in this program</h3>${progX}` : ''}
    ${other.length ? `<h3>Also open to students at ${esc(short(s.id))}</h3><div class="row">${other.map(xpChip).join('')}</div>` : ''}
    <div class="row" style="margin-top:28px">
      ${u ? `<a class="btn primary big" href="${esc(u)}" target="_blank" rel="noopener">Official program page ↗</a>` : ''}
      <button type="button" class="btn big${on ? ' on' : ''}" data-cmp="${esc(p.id)}" aria-pressed="${on}">${on ? 'In compare ✓' : 'Compare'}</button>
      <a class="btn big" href="#school-${esc(s.id)}" data-close>About ${esc(short(s.id))}</a>
    </div></div>`;
  sh.hidden = false; document.body.style.overflow = 'hidden';
  openProgram.last = document.activeElement;
  sh.querySelector('.close').focus();
}
const closeSheet = () => { const sh = $('#sheet'); if (sh.hidden) return; sh.hidden = true; document.body.style.overflow = ''; openProgram.last?.focus?.(); };

// ---------- school page ----------
function viewSchool(id) {
  const s = S[id];
  if (!s) { app.innerHTML = `<section class="band wrap"><h1>University not found</h1><p><a href="#schools">See all universities</a></p></section>`; return; }
  const ps = D.programs.filter(p => p.school === id);
  const cnt = l => ps.filter(p => p.level === l).length;
  const t = s.tuition || {}, a = s.admissions || {};
  const site = safeUrl(s.website);
  app.innerHTML = `
  <section class="schoolhero band"><div class="wrap">
    <div><p class="crumb"><a href="#schools">Universities</a> / ${esc(s.shortName || s.name)}</p>
      <h1>${esc(s.name)}</h1>
      ${s.summary ? `<p>${esc(s.summary)}</p>` : ''}
      <div class="row">${site ? `<a class="btn big" style="color:var(--ink)" href="${esc(site)}" target="_blank" rel="noopener">Official website ↗</a>` : ''}${safeUrl(s.programsUrl) ? `<a class="btn big" style="color:var(--ink)" href="${esc(s.programsUrl)}" target="_blank" rel="noopener">Program list ↗</a>` : ''}</div>
    </div>
    <div class="facts">
      <div><b>${esc((s.campuses && s.campuses.length ? s.campuses : [cityOf(id)]).join(', '))}</b><span>Campus</span></div>
      ${s.founded ? `<div><b>${esc(s.founded)}</b><span>Founded</span></div>` : ''}
      ${s.enrolment ? `<div><b>${Number(s.enrolment).toLocaleString('en-CA')}</b><span>Students, about</span></div>` : ''}
      <div><b>${esc(s.language || 'English')}</b><span>Language of study</span></div>
      <div><b>${cnt('undergraduate') + cnt('diploma') + cnt('certificate')}</b><span>Undergrad, diploma &amp; certificate</span></div>
      <div><b>${cnt('graduate')}</b><span>Graduate programs</span></div>
    </div>
  </div></section>
  <section class="band"><div class="wrap sec">
    <div class="card"><h3>Tuition${t.year ? ` <span class="muted" style="font-weight:400">${esc(t.year)}</span>` : ''}</h3>
      <dl class="kv" style="margin:0">
        <dt>Undergraduate, Canadian</dt><dd>${money(t.domesticUndergrad) ?? 'Not published'}</dd>
        <dt>Undergraduate, international</dt><dd>${money(t.internationalUndergrad) ?? 'Not published'}</dd>
        ${t.domesticGrad || t.internationalGrad ? `<dt>Graduate, Canadian</dt><dd>${money(t.domesticGrad) ?? '—'}</dd><dt>Graduate, international</dt><dd>${money(t.internationalGrad) ?? '—'}</dd>` : ''}
      </dl>
      ${t.note ? `<p class="muted" style="font-size:14px;margin-top:10px">${esc(t.note)}</p>` : ''}
      ${safeUrl(t.url) ? `<p style="margin-top:10px"><a href="${esc(t.url)}" target="_blank" rel="noopener">Tuition and fees ↗</a></p>` : ''}</div>
    <div class="card"><h3>Admissions</h3>
      <dl class="kv" style="margin:0">
        ${a.undergradMinimum ? `<dt>Undergraduate</dt><dd>${esc(a.undergradMinimum)}</dd>` : ''}
        ${a.gradMinimum ? `<dt>Graduate</dt><dd>${esc(a.gradMinimum)}</dd>` : ''}
        ${a.englishRequirement ? `<dt>English</dt><dd>${esc(a.englishRequirement)}</dd>` : ''}
        ${a.applicationDeadline ? `<dt>Deadline</dt><dd>${esc(a.applicationDeadline)}</dd>` : ''}
      </dl>
      ${safeUrl(a.url) ? `<p style="margin-top:10px"><a href="${esc(a.url)}" target="_blank" rel="noopener">Admission requirements ↗</a></p>` : ''}</div>
  </div></section>
  ${(s.experiential || []).length || (s.highlights || []).length ? `<section class="band" style="background:var(--surface)"><div class="wrap">
    <h2>Learning beyond the classroom</h2>
    ${(s.highlights || []).length ? `<ul class="highlights">${s.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
    <div class="xpgrid">${(s.experiential || []).map(e => `<div class="card" style="--c:${XP[e.type]?.[1] ?? '#666'}"><h3>${esc(e.name || xpLabel(e.type))}</h3><p class="muted" style="font-size:13px;margin-bottom:6px">${esc(xpLabel(e.type))}</p><p>${esc(e.description)}</p>${safeUrl(e.url) ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">Learn more ↗</a>` : ''}</div>`).join('')}</div>
  </div></section>` : ''}
  <section class="band"><div class="wrap">
    <h2>All ${plural(ps.length, 'program')}</h2>
    <div class="progtools"><label for="sq" class="skip">Filter programs</label><input id="sq" type="search" placeholder="Filter ${esc(short(id))} programs">
      <div class="tabs" role="group" aria-label="Level">${[['', 'All'], ...Object.entries(LEVEL)].filter(([l]) => !l || cnt(l)).map(([l, n]) => `<button type="button" data-l="${l}" aria-pressed="${!l}">${n}</button>`).join('')}</div></div>
    <div id="sprogs"></div>
  </div></section>
  ${(s.sources || []).length ? `<section class="band" style="padding-top:0"><div class="wrap"><details><summary class="muted" style="cursor:pointer">Sources (${s.sources.length})${s.lastVerified ? `, checked ${esc(s.lastVerified)}` : ''}</summary><ol class="srcs">${s.sources.filter(safeUrl).map(u => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(u.replace(/^https?:\/\/(www\.)?/, ''))}</a></li>`).join('')}</ol></details></div></section>` : ''}`;
  let lvl = '';
  const draw = () => {
    const tq = tokens($('#sq').value);
    const list = ps.filter(p => (!lvl || p.level === lvl) && score(p, tq));
    const g = Object.groupBy ? Object.groupBy(list, p => p.field) : list.reduce((o, p) => ((o[p.field] ||= []).push(p), o), {});
    $('#sprogs').innerHTML = list.length ? D.fields.filter(f => g[f]).map(f => `<div class="fieldgrp"><h3><span>${esc(f)}</span><span class="muted" style="font-weight:400">${g[f].length}</span></h3>
      ${g[f].map(p => `<div class="mini"><div><button type="button" class="name" data-open="${esc(p.id)}">${esc(p.name)}</button> <span class="lvl ${p.level}">${esc(LEVEL[p.level])}</span><div class="c">${esc(p.credentials.join(' · '))}</div></div>
        <div class="x">${p.experiential.slice(0, 4).map(xpChip).join('')}</div></div>`).join('')}</div>`).join('') : '<div class="empty"><p>No programs match that filter.</p></div>';
  };
  $('#sq').addEventListener('input', draw);
  app.querySelector('.tabs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b) return; lvl = b.dataset.l; app.querySelectorAll('.tabs button').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  draw();
}

// ---------- universities index ----------
function viewSchools() {
  app.innerHTML = `<section class="band"><div class="wrap">
    <div class="unihead"><div><h1>Nova Scotia's ${D.schools.length} universities</h1><p class="muted" style="margin-top:12px;font-size:17px;max-width:52ch">From a 400-student theology school to Atlantic Canada's largest research university. Select a pin or a card to see a school's programs, co-op, exchange, admissions and tuition.</p></div>
      <div class="map" id="umap"><svg role="group" aria-label="Map of Nova Scotia campuses"></svg></div></div>
    <div class="uni-grid" style="margin-top:28px">${D.schools.map(s => {
      const ps = D.programs.filter(p => p.school === s.id);
      return `<a class="uni" href="#school-${esc(s.id)}"><h3>${esc(s.name)}</h3><span class="city">${esc(cityOf(s.id))}${s.language && s.language !== 'English' ? ` · ${esc(s.language)}` : ''}${s.founded ? ` · since ${esc(s.founded)}` : ''}</span>
        <span class="dots">${[...new Set((s.experiential || []).map(e => e.type))].slice(0, 8).map(t => `<span class="chip" style="--c:${XP[t]?.[1]};margin:0 4px 4px 0"><i></i>${esc(xpLabel(t))}</span>`).join('')}</span>
        <div class="nums"><div><b>${ps.filter(p => p.level !== 'graduate').length}</b><span>undergrad &amp; diploma</span></div><div><b>${ps.filter(p => p.level === 'graduate').length}</b><span>graduate</span></div><div><b>${money(s.tuition?.domesticUndergrad) ?? '—'}</b><span>tuition, Canadian</span></div></div></a>`;
    }).join('')}</div></div></section>`;
  drawMap($('#umap'), { light: true, onPick: c => { const ids = pinsData().find(p => p.city === c)?.ids || []; if (ids.length === 1) location.hash = 'school-' + ids[0]; else { clearFilters(); st.q = ''; st.city.add(c); location.hash = ''; } } });
}

// ---------- compare ----------
function viewCompare() {
  const ps = cmp.map(id => D.programs.find(p => p.id === id)).filter(Boolean);
  if (!ps.length) {
    app.innerHTML = `<section class="band"><div class="wrap"><h1>Compare programs</h1><div class="empty" style="margin-top:24px"><h3>Nothing to compare yet</h3><p>Search for a subject and press “Compare” on up to four programs to see them side by side.</p><p style="margin-top:16px"><a class="btn primary big" href="#">Start searching</a></p></div></div></section>`;
    return;
  }
  const col = f => ps.map(p => `<td>${f(p, S[p.school])}</td>`).join('');
  const xs = Object.keys(XP).filter(t => ps.some(p => p.experiential.includes(t) || (S[p.school].experiential || []).some(e => e.type === t)));
  const tu = (p, s, k) => money(p.level === 'graduate' ? s.tuition?.[k + 'Grad'] : s.tuition?.[k + 'Undergrad']) ?? '—';
  app.innerHTML = `<section class="band"><div class="wrap">
    <div class="resbar"><h1>Compare ${plural(ps.length, 'program')}</h1><button type="button" class="btn" id="cmpClear">Clear all</button></div>
    <p class="muted" style="margin-bottom:18px">Filled dot: the program lists it. Ring: offered by the university, ask the department whether it applies.</p>
    <div class="scroll"><table class="cmp"><thead><tr><th></th>${ps.map(p => `<th scope="col"><button type="button" class="linkbtn" style="all:unset;cursor:pointer" data-open="${esc(p.id)}">${esc(p.name)}</button><span class="muted" style="display:block;font:400 14px Inter,sans-serif">${esc(S[p.school].name)}</span><button type="button" class="linkbtn rm" data-cmp-rm="${esc(p.id)}">Remove</button></th>`).join('')}</tr></thead><tbody>
      <tr><th scope="row">Level</th>${col(p => esc(LEVEL[p.level]))}</tr>
      <tr><th scope="row">Credentials</th>${col(p => p.credentials.map(c => `<span class="chip cred" style="margin:0 4px 4px 0">${esc(c)}</span>`).join('') || '—')}</tr>
      <tr><th scope="row">Length</th>${col(p => esc(p.duration || '—'))}</tr>
      <tr><th scope="row">Faculty</th>${col(p => esc(p.faculty || '—'))}</tr>
      <tr><th scope="row">Options</th>${col(p => esc(p.options.join(', ') || '—'))}</tr>
      ${xs.map(t => `<tr class="xp"><th scope="row" style="text-align:left">${esc(xpLabel(t))}</th>${col((p, s) => p.experiential.includes(t) ? '<span class="yes x" title="Listed for this program"></span>' : (s.experiential || []).some(e => e.type === t) ? '<span class="yes x" style="background:none;border:2px solid var(--kelp)" title="University-wide"></span>' : '<span class="no"></span>')}</tr>`).join('')}
      <tr><th scope="row">Admission</th>${col((p, s) => esc(p.admission || (p.level === 'graduate' ? s.admissions?.gradMinimum : s.admissions?.undergradMinimum) || '—'))}</tr>
      <tr><th scope="row">Tuition, Canadian</th>${col((p, s) => `<span class="nowrap">${tu(p, s, 'domestic')}</span>`)}</tr>
      <tr><th scope="row">Tuition, international</th>${col((p, s) => `<span class="nowrap">${tu(p, s, 'international')}</span>`)}</tr>
      <tr><th scope="row">City</th>${col(p => esc(cityOf(p.school)))}</tr>
      <tr><th scope="row">University size</th>${col((p, s) => s.enrolment ? `${Number(s.enrolment).toLocaleString('en-CA')} students` : '—')}</tr>
      <tr><th scope="row">Language</th>${col((p, s) => esc(s.language || 'English'))}</tr>
      <tr><th scope="row">Official page</th>${col(p => safeUrl(p.url) ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">Open ↗</a>` : '—')}</tr>
    </tbody></table></div></div></section>`;
  $('#cmpClear').addEventListener('click', () => { cmp = []; saveCmp(); viewCompare(); });
}

// ---------- about ----------
function viewAbout() {
  const srcs = D.schools.reduce((a, s) => a + (s.sources || []).length, 0);
  app.innerHTML = `<section class="band"><div class="wrap prose">
    <h1>About the data</h1>
    <p>NS Program Finder brings together the programs of Nova Scotia's ${D.schools.length} universities in one searchable place. Every entry was compiled from the universities' own websites, academic calendars and viewbooks (${srcs.toLocaleString('en-CA')} source pages), and links back to the official page it came from. Last compiled ${esc(D.generated || '')}.</p>
    <h2>What each entry tells you</h2>
    <ul><li><b>Credentials</b>: the degrees, diplomas or certificates the program leads to (for example BSc, BSc Honours, MSc, PhD).</li>
    <li><b>Experiential learning</b>: co-op, internships, exchange, study abroad, service learning, research, practicums and field schools. A tag on a program means an official page connects that opportunity to the program. University-wide opportunities are listed on each university's page.</li>
    <li><b>Admissions and tuition</b>: program-specific requirements where the university publishes them, otherwise the university-wide minimum. Tuition is the typical full-time annual tuition (before fees) for that university, not a quote for a specific program.</li></ul>
    <h2>Limits</h2>
    <p>Programs, requirements and fees change every year, and some programs (especially professional and graduate ones) set their own tuition. Treat this as a starting point and confirm on the official page before applying. Nova Scotia Community College is not included yet.</p>
    <h2>Universities covered</h2>
    <ul>${D.schools.map(s => `<li><a href="#school-${esc(s.id)}">${esc(s.name)}</a>: ${plural(D.programs.filter(p => p.school === s.id).length, 'program')}${s.lastVerified ? `, checked ${esc(s.lastVerified)}` : ''}</li>`).join('')}</ul>
  </div></section>`;
}

// ---------- router & global events ----------
function route() {
  closeSheet();
  const h = decodeURIComponent(location.hash.slice(1));
  const r = h.startsWith('school-') ? 'schools' : h || 'search';
  document.querySelectorAll('.nav a').forEach(a => a.toggleAttribute('aria-current', a.dataset.r === r) || a.dataset.r !== r || a.setAttribute('aria-current', 'page'));
  refresh.bound = false;
  if (h.startsWith('school-')) viewSchool(h.slice(7));
  else if (h === 'schools') viewSchools();
  else if (h === 'compare') viewCompare();
  else if (h === 'about') viewAbout();
  else viewSearch();
  if (route.ran) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
  route.ran = true;
}
document.addEventListener('click', e => {
  const o = e.target.closest('[data-open]'); if (o) { openProgram(o.dataset.open); return; }
  const c = e.target.closest('[data-cmp]'); if (c) { toggleCmp(c.dataset.cmp); return; }
  const r = e.target.closest('[data-cmp-rm]'); if (r) { cmp = cmp.filter(x => x !== r.dataset.cmpRm); saveCmp(); viewCompare(); return; }
  if (e.target.closest('[data-close]') || e.target.id === 'sheet') { closeSheet(); return; }
  if (e.target.id === 'more') { st.limit += 30; renderResults(run.cache.res); return; }
  if (e.target.id === 'clearAll') { clearFilters(); refresh(); drawMapSearch(); return; }
  if (e.target.closest('#sort')) return;
  const rm = e.target.closest('[data-rm]');
  if (rm) { const k = rm.dataset.rm; k === 'maxT' ? st.maxT = 0 : st[k].delete(rm.dataset.v); refresh(); if (k === 'city') drawMapSearch(); return; }
  const only = e.target.closest('[data-only]'); if (only) { st.school.clear(); st.school.add(only.dataset.only); refresh(); }
});
document.addEventListener('change', e => { if (e.target.id === 'sort') { st.sort = e.target.value; renderResults(run.cache.res = run()); } });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); if (e.key === '/' && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName) && $('#q')) { e.preventDefault(); $('#q').focus(); } });
window.addEventListener('hashchange', route);
$('#footMeta').textContent = `${D.programs.length.toLocaleString('en-CA')} programs from ${D.schools.length} universities · compiled ${D.generated || ''}`;
saveCmp();
route();
}
