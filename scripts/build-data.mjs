// Merges data/schools/*.json into data/data.js (window.NSPF) and validates it.
// Run: node scripts/build-data.mjs
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'data', 'schools');
const FIELDS = ['Arts & Humanities','Social Sciences','Business & Economics','Science & Mathematics','Computer Science & Technology','Engineering','Health Sciences','Nursing','Medicine & Dentistry','Education','Law','Fine Arts & Design','Music & Performing Arts','Agriculture & Environment','Theology & Religious Studies','Interdisciplinary'];
const LEVELS = ['undergraduate','graduate','diploma','certificate'];
const XP = ['coop','internship','exchange','study-abroad','service-learning','research','practicum','field-school','entrepreneurship','work-study','mentorship'];
const warn = [];
const norm = s => String(s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '');
const fieldOf = f => FIELDS.find(x => norm(x) === norm(f)) ?? (warn.push(`field "${f}" -> Interdisciplinary`), 'Interdisciplinary');
const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const xpOf = (list, where) => [...new Set((list ?? []).map(t => {
  const k = slug(t).replace(/^co-op$/, 'coop').replace(/^service$/, 'service-learning');
  if (!XP.includes(k)) { warn.push(`${where}: unknown experiential "${t}" dropped`); return null; }
  return k;
}).filter(Boolean))];

export function build(files) {
  const schools = [], programs = [], ids = new Set();
  for (const s of files.filter(f => !f.extraFor)) {
    assert.ok(s.id && s.name, 'school needs id and name');
    const extra = files.filter(f => f.extraFor === s.id);
    const all = [...(s.programs ?? []), ...extra.flatMap(e => e.programs ?? [])];
    const sources = [...new Set([...(s.sources ?? []), ...extra.flatMap(e => e.sources ?? [])])];
    for (const p of all) {
      if (!p?.name) { warn.push(`${s.id}: program without name skipped`); continue; }
      let level = String(p.level ?? '').toLowerCase();
      if (!LEVELS.includes(level)) { warn.push(`${s.id}/${p.name}: level "${p.level}" -> undergraduate`); level = 'undergraduate'; }
      let id = `${s.id}-${slug(p.name)}-${level[0]}`;
      for (let n = 2; ids.has(id); n++) id = `${s.id}-${slug(p.name)}-${level[0]}${n}`;
      ids.add(id);
      programs.push({
        id, school: s.id, name: String(p.name).trim(), level,
        credentials: [...new Set((p.credentials ?? []).map(String))],
        faculty: p.faculty ?? null, field: fieldOf(p.field),
        keywords: (p.keywords ?? []).map(String), duration: p.duration ?? null,
        description: p.description ?? null, experiential: xpOf(p.experiential, `${s.id}/${p.name}`),
        options: (p.options ?? []).map(String), admission: p.admission ?? null,
        url: p.url ?? s.programsUrl ?? s.website ?? null,
      });
    }
    const { programs: _, ...rest } = s;
    schools.push({ ...rest, sources,
      experiential: (s.experiential ?? []).map(e => ({ ...e, type: xpOf([e.type], s.id)[0] ?? 'mentorship' })) });
  }
  schools.sort((a, b) => a.name.localeCompare(b.name));
  programs.sort((a, b) => a.name.localeCompare(b.name) || a.school.localeCompare(b.school));
  return { schools, programs, fields: FIELDS, xp: XP };
}

const files = readdirSync(dir).filter(f => f.endsWith('.json')).map(f => {
  const j = JSON.parse(readFileSync(join(dir, f), 'utf8'));
  const m = f.match(/^([a-z]+)\.(.+)\.json$/); // e.g. dal.grad.json adds programs to dal
  return m ? { ...j, extraFor: m[1] } : j;
});
const data = build(files);
data.generated = new Date().toISOString().slice(0, 10);

// self-check
assert.ok(data.schools.length > 0, 'no schools');
for (const p of data.programs) {
  assert.ok(data.schools.some(s => s.id === p.school), `orphan program ${p.id}`);
  assert.ok(FIELDS.includes(p.field));
}
writeFileSync(join(root, 'data', 'data.js'), `window.NSPF=${JSON.stringify(data)};\n`);
const by = Object.groupBy(data.programs, p => p.school);
console.log(data.schools.map(s => `${s.id}: ${by[s.id]?.length ?? 0} programs`).join('\n'));
console.log(`total ${data.programs.length} programs, ${data.schools.length} schools`);
if (warn.length) console.log(`warnings (${warn.length}):\n  ` + warn.slice(0, 40).join('\n  '));
