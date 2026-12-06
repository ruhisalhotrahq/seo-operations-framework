// Attempts to generate every approved page from approved content in <config>/content/, and drafts the test fixtures.
// Writes render models and a report to the output folder. Never publishes anything.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { loadSite, loadContent } from '../reusable-modules/config.mjs';
import { generatePage, fieldSpecFor, findDuplicatePages } from '../reusable-modules/generate.mjs';
import * as fixtures from '../tests/fixtures/content.mjs';

// Usage: node automation/scripts/generate-pages.mjs <config-folder> [output-folder]
const DIR = resolve(process.argv[2] || 'examples/synthetic-company/automation-config') + '/';
const OUT = resolve(process.argv[3] || join(DIR, '..', 'automation-output')) + '/';
mkdirSync(OUT, { recursive: true });
mkdirSync(OUT + 'drafts', { recursive: true }); mkdirSync(OUT + 'fixture-drafts', { recursive: true });
const ctx = loadSite(DIR);
const L = [`# Page generation report — ${ctx.today}`, ''];

L.push('## 1. Approved content in the configuration folder', '', '| Page | Status | Result | Why |', '|---|---|---|---|');
for (const p of ctx.pages.filter(p => p.kind === 'page')) {
  const r = generatePage(p, loadContent(DIR, p.id), ctx, 'draft');
  if (r.ok) writeFileSync(`${OUT}drafts/${p.id}.json`, JSON.stringify(r.model, null, 2));
  const why = r.ok ? 'Draft generated' : r.issues.filter(i => i.severity !== 'warning').map(i => i.message).slice(0, 2).join('; ');
  L.push(`| ${p.id} ${p.name} | ${p.status} | ${r.ok ? 'generated (draft)' : 'not generated'} | ${why.replace(/\|/g, '/')} |`);
}

L.push('', '## 2. What each approved page needs before it can be generated', '');
for (const p of ctx.pages.filter(p => p.kind === 'page' && p.status === 'approved' && ctx.templates.templates[p.template] && !ctx.templates.templates[p.template].existingSystem && p.scope !== 'technical-hygiene-only')) {
  const spec = fieldSpecFor(p, ctx.templates);
  const req = spec.filter(f => f.required);
  L.push(`### ${p.id} ${p.name} (${p.url})`, '',
    `Required fields: ${req.length} · of which need high-risk approval (legal, founder, finance, customer, individual, privacy): ${req.filter(f => f.highRisk).length}`, '',
    '| Field | Required | Approver | Waits on decision |', '|---|---|---|---|',
    ...spec.map(f => `| ${f.name} | ${f.required ? 'yes' : 'optional'} | ${f.approver}${f.highRisk ? ' ⚠' : ''} | ${f.decision || ''} |`), '');
}

L.push('## 3. Fixture run (fictional content, draft mode)', '', '| Page | Result | Notes |', '|---|---|---|');
const models = [];
for (const [id, content] of Object.entries(fixtures).filter(([k]) => /^P\d/.test(k))) {
  const p = ctx.pages.find(x => x.id === id);
  const r = generatePage(p, content, ctx, 'draft');
  if (r.ok) { models.push(r.model); writeFileSync(`${OUT}fixture-drafts/${id}.json`, JSON.stringify(r.model, null, 2)); }
  L.push(`| ${id} | ${r.ok ? 'draft generated' : 'refused'} | ${r.ok ? `robots ${r.model.metadata.robots}; schema ${r.model.schema.map(s => s['@type']).join(', ')}` : r.issues.filter(i => i.severity !== 'warning').map(i => i.message).join('; ')} |`);
}
const dups = findDuplicatePages(models);
L.push('', `Duplicate check across fixture drafts: ${dups.length ? dups.map(d => d.message).join('; ') : 'no duplicates'}`);
writeFileSync(OUT + 'generation-report.md', L.join('\n') + '\n');
console.log(L.slice(0, 30).join('\n'));
