// Builds <config>/pages.json from url-map.csv, keyword-map.csv and page-status.json (the Phase 3 outputs).
// Usage: node automation/scripts/build-config.mjs <config-folder>
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { readCsv } from '../reusable-modules/lib/csv.mjs';

const dir = resolve(process.argv[2] || 'examples/synthetic-company/automation-config');
const urlMap = readCsv(join(dir, 'url-map.csv'));
const kwMap = readCsv(join(dir, 'keyword-map.csv'));
const status = JSON.parse(readFileSync(join(dir, 'page-status.json'), 'utf8'));
const decisions = JSON.parse(readFileSync(join(dir, 'decisions.json'), 'utf8'));
const templates = JSON.parse(readFileSync(join(dir, 'templates.json'), 'utf8'));
const isOpen = (d) => decisions[d] ? decisions[d].status !== 'decided' : true;

const pages = []; const problems = [];
for (const r of urlMap) {
  const id = r.page_id; const st = status.pages[id];
  if (!st) { problems.push(`${id}: no status in page-status.json`); continue; }
  const isRoute = id.startsWith('R');
  const [tpl, variantSuffix] = (r.template_id || '').split('-');
  const pageKw = kwMap.filter((k) => k.assigned_page_id === id);
  const primaryId = (r.primary_keyword_id.match(/^[A-Z]+\d+/) || [null])[0];
  const primary = primaryId ? kwMap.find((k) => k.keyword_id === primaryId) : null;
  const urlField = isRoute ? r.existing_url : r.recommended_url;
  pages.push({
    id, name: r.page_name, kind: isRoute ? 'route' : 'page',
    url: urlField.replace(/\{[^}]+\}.*$/, ':id').replace(/ .*$/, ''), dynamic: /\{/.test(urlField), existingUrl: r.existing_url,
    redirectTo: isRoute && /\(via 301\)/.test(r.recommended_url) ? r.recommended_url.replace(/ \(via 301\).*/, '') : null,
    targetStatus: /^(404|410)/.test(r.recommended_url) ? Number(r.recommended_url.slice(0, 3)) : null,
    template: tpl && tpl !== '—' ? tpl : null,
    variant: tpl === 'T3' ? (templates.pageVariants?.[id] || variantSuffix || null) : null,
    category: r.architecture_category, status: st.status, journey: st.journey, blockedBy: st.blockedBy || [], fieldDecisions: st.fieldDecisions || [],
    scope: st.scope || 'full', releaseNeeds: st.releaseNeeds || [], reason: st.reason, live: r.currently_live === 'yes',
    indexTarget: /^Yes/.test(r.indexable) && !/if built|until|when/i.test(r.indexable) ? true : /^Conditional|if built|when/i.test(r.indexable) ? 'conditional' : false,
    primaryKeyword: primary ? { id: primary.keyword_id, keyword: primary.keyword, market: primary.market } : null,
    conditionalKeywords: Object.entries(st.conditionalKeywords || {}).filter(([, d]) => isOpen(d)).map(([kid, d]) => ({ id: kid, keyword: kwMap.find((k) => k.keyword_id === kid)?.keyword, decision: d })),
    allowedKeywords: pageKw.filter((k) => !/Excluded|Parked|Context/.test(k.mapping_role)).map((k) => k.keyword),
    dependsOn: r.depends_on_decisions,
  });
}
const excludedKeywords = kwMap.filter((k) => /^Excluded/.test(k.mapping_role)).map((k) => ({ id: k.keyword_id, keyword: k.keyword, audience: k.audience, cluster: k.cluster_id }));
writeFileSync(join(dir, 'pages.json'), JSON.stringify({ _generated: 'by automation/scripts/build-config.mjs. Do not edit by hand.', pages, excludedKeywords }, null, 2));
console.log('pages.json written:', pages.length, 'entries;', excludedKeywords.length, 'excluded keywords');
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
