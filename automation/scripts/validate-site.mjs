// Validates a company's automation configuration and writes the proposed technical outputs to an output folder.
// Nothing here touches the live website.
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { loadSite } from '../reusable-modules/config.mjs';
import { buildRobotsTxt, validateRobotsTxt, sitemapEntries, sitemapXml, validateSitemap, resolveRoute, robotsDirective, canonicalUrl, parseRobotsTxt } from '../reusable-modules/indexing.mjs';
import { planLinks, findOrphans } from '../reusable-modules/links.mjs';
import { readCsv } from '../reusable-modules/lib/csv.mjs';

// Usage: node automation/scripts/validate-site.mjs <config-folder> [output-folder]
const DIR = resolve(process.argv[2] || 'examples/synthetic-company/automation-config') + '/';
const OUT = resolve(process.argv[3] || join(DIR, '..', 'automation-output')) + '/';
mkdirSync(OUT, { recursive: true });
const ctx = loadSite(DIR);
const issues = [];
const add = (severity, code, message) => issues.push({ severity, code, message });

// 1. Configuration integrity.
const ids = new Set(ctx.pages.map(p => p.id));
const KNOWN_NON_DECISION = /^(ACCESS|ENG|MEASURE)-/;
for (const p of ctx.pages) {
  if (!['approved', 'conditional', 'blocked', 'excluded'].includes(p.status)) add('error', 'cfg-status', `${p.id} has invalid status ${p.status}`);
  if (p.kind === 'page' && p.template && !ctx.templates.templates[p.template] && p.template !== 'T7') add('error', 'cfg-template', `${p.id} template ${p.template} missing`);
  if (p.kind === 'page' && !p.template && !/Existing/.test(p.category)) add('error', 'cfg-template', `${p.id} has no template`);
  for (const b of [...p.blockedBy, ...p.fieldDecisions]) if (!ctx.decisions[b] && !KNOWN_NON_DECISION.test(b)) add('error', 'cfg-unknown-dependency', `${p.id} depends on unknown item ${b}`);
  if (p.status === 'approved' && p.blockedBy.length) add('error', 'cfg-approved-but-blocked', `${p.id} is approved but lists blockers ${p.blockedBy}`);
  if (p.status === 'approved' && p.indexTarget === 'conditional') add('warning', 'cfg-approved-conditional-index', `${p.id} approved but indexability is conditional in the URL map`);
  for (const d of p.blockedBy) if (ctx.decisions[d]?.status === 'decided') add('warning', 'cfg-decision-now-decided', `${p.id} is ${p.status} on ${d}, which is now decided: review its status`);
}
const kw = readCsv(DIR + 'keyword-map.csv');
for (const k of kw) if (/^P/.test(k.assigned_page_id) && !/^Parked/.test(k.assigned_page_id) && !ids.has(k.assigned_page_id)) add('error', 'cfg-keyword-page', `${k.keyword_id} assigned to unknown page ${k.assigned_page_id}`);
for (const [from, r] of Object.entries(ctx.rules.contextual)) for (const t of [...r.required, ...r.optional, from]) if (!ids.has(t)) add('error', 'cfg-link-target', `Link rule ${from} → ${t}: unknown page`);
const primaries = new Map();
for (const p of ctx.pages.filter(p => p.primaryKeyword)) { const key = `${p.primaryKeyword.keyword}|${p.primaryKeyword.market}`; if (primaries.has(key)) add('error', 'cfg-primary-cannibalisation', `${p.id} and ${primaries.get(key)} share primary keyword ${key}`); primaries.set(key, p.id); }
const urls = new Map();
for (const p of ctx.pages.filter(p => p.kind === 'page')) { if (urls.has(p.url)) add('error', 'cfg-duplicate-url', `${p.id} and ${urls.get(p.url)} share ${p.url}`); urls.set(p.url, p.id); }

// 2. Proposed robots.txt and sitemap for the site as it stands (no new pages released).
const robotsTxt = buildRobotsTxt(ctx.site, ctx.pages);
const entries = sitemapEntries(ctx.pages, ctx.site);
for (const i of validateRobotsTxt(robotsTxt, ctx.pages, ctx.site)) add(i.severity, i.code, i.message);
for (const i of validateSitemap(entries, ctx.pages, ctx.site, { today: ctx.today, disallow: parseRobotsTxt(robotsTxt).disallow })) add(i.severity, i.code, i.message);
writeFileSync(OUT + 'proposed-robots.txt', robotsTxt);
writeFileSync(OUT + 'proposed-sitemap-pages.xml', sitemapXml(entries));

// 3. Page-by-page directives and route behaviour.
const rows = [['id', 'url', 'status', 'robots', 'robots_reason', 'canonical', 'route_today', 'route_after_R08']];
for (const p of ctx.pages) {
  const d = robotsDirective(p);
  const probe = p.dynamic ? p.url.replace(':id', 'example') : p.url;
  const ok = /^\//.test(probe);
  const now = ok ? resolveRoute(probe, { pages: ctx.pages, site: ctx.site }) : { status: '—' };
  const after = ok ? resolveRoute(probe, { pages: ctx.pages, site: ctx.site, catchAllReplaced: true }) : { status: '—' };
  rows.push([p.id, p.url, p.status, d.directive || 'leave unchanged', d.reason, p.kind === 'page' && !p.dynamic ? canonicalUrl(p.url, ctx.site) : '', `${now.status}${now.location ? ' → ' + now.location : ''}`, `${after.status}${after.location ? ' → ' + after.location : ''}`]);
}
writeFileSync(OUT + 'page-directives.csv', rows.map(r => r.map(c => /[",\n]/.test(String(c)) ? `"${String(c).replace(/"/g, '""')}"` : c).join(',')).join('\n') + '\n');

// 4. Link plan for what is live today, and for the first approved release set.
const today = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: ctx.decisions });
const firstSet = new Set(ctx.pages.filter(p => p.kind === 'page' && p.status === 'approved' && !p.live && p.scope !== 'technical-hygiene-only').map(p => p.id));
const afterFirst = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: ctx.decisions, releasedIds: firstSet });
writeFileSync(OUT + 'link-plan.json', JSON.stringify({ today, afterFirstApprovedSet: { released: [...firstSet], plan: afterFirst, orphans: findOrphans(afterFirst, { pages: ctx.pages, releasedIds: firstSet }) } }, null, 2));
for (const o of findOrphans(afterFirst, { pages: ctx.pages, releasedIds: firstSet })) add('error', 'link-orphan', `${o} would be orphaned in the first release set`);

// 5. Report.
const tally = ctx.pages.reduce((a, p) => (a[p.status] = (a[p.status] || 0) + 1, a), {});
const open = Object.entries(ctx.decisions).filter(([k, v]) => !k.startsWith('_') && v.status !== 'decided').map(([k]) => k);
const lines = [
  `# Site validation — ${ctx.today}`, '',
  `Pages and routes by status: ${Object.entries(tally).map(([k, v]) => `${k} ${v}`).join(', ')}`,
  `Open decisions: ${open.join(', ')}`,
  `Errors: ${issues.filter(i => i.severity === 'error').length} · Warnings: ${issues.filter(i => i.severity === 'warning').length} · Notes: ${issues.filter(i => i.severity === 'info').length}`, '',
  '| Severity | Code | Message |', '|---|---|---|',
  ...issues.map(i => `| ${i.severity} | ${i.code} | ${i.message.replace(/\|/g, '/')} |`), '',
  `Proposed sitemap (static pages): ${entries.map(e => e.loc).join(', ')}`,
  `First approved release set (when content is approved): ${[...firstSet].join(', ')}`,
];
writeFileSync(OUT + 'site-validation.md', lines.join('\n') + '\n');
console.log(lines.slice(0, 6).join('\n'));
if (issues.some(i => i.severity === 'error')) process.exit(1);
