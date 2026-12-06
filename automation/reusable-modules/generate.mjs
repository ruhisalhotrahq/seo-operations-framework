// Page generation: turns an approved page + approved content record into a render model that a Next.js
// page component can display. It never writes copy. Missing, unapproved, decision-pending, placeholder or
// forbidden-source fields stop generation.
import { isDecided } from './indexing.mjs';
import { buildMetadata } from './metadata.mjs';
import { webPage, breadcrumb, service, article, organization, website } from './schema.mjs';
import { scanPrivacy } from './privacy.mjs';
import { allStrings, wordShingles, jaccard, norm } from './lib/text.mjs';

const issue = (severity, code, message, extra = {}) => ({ severity, code, message, ...extra });
const PLACEHOLDER = /\b(tbd|todo|lorem|ipsum|xxx|placeholder)\b|\{\{|\[\[/i;

/** The complete field list for a page: common + template + variant(s). */
export function fieldSpecFor(page, templates) {
  const t = templates.templates[page.template];
  if (!t) return null;
  const fields = [...templates.commonFields, ...t.fields];
  if (page.variant && t.variants) {
    const base = page.variant.split(':')[0];
    if (base !== page.variant && t.variants[base]) fields.push(...t.variants[base].fields);
    if (t.variants[page.variant]) fields.push(...t.variants[page.variant].fields);
  }
  const map = new Map(); for (const f of fields) map.set(f.name, { ...map.get(f.name), ...f });
  return [...map.values()].map(f => ({ ...f, required: f.required || (f.requiredFor || []).includes(page.journey), highRisk: templates.highRiskApprovers.includes(f.approver) }));
}

const isEmpty = (v) => v == null || v === '' || (Array.isArray(v) && v.length === 0);

/** Field-by-field check of a content record. Returns { fields: [...states], issues }. */
export function checkContent(page, content, spec, { decisions, privacyRules }) {
  const issues = []; const states = [];
  const at = { pageId: page.id };
  if (!content) return { fields: spec.map(f => ({ name: f.name, required: f.required, state: 'missing' })), issues: [issue('error', 'content-missing', `${page.id}: no content record`, at)] };
  if (content.page_id !== page.id) issues.push(issue('error', 'content-page-mismatch', `Content record is for ${content.page_id}, not ${page.id}`, at));
  const known = new Set(spec.map(f => f.name));
  for (const k of Object.keys(content.fields || {})) if (!known.has(k)) issues.push(issue('warning', 'content-unknown-field', `${page.id}: field "${k}" is not in the template spec and will be ignored`, at));

  for (const f of spec) {
    const rec = content.fields?.[f.name];
    let state = 'approved';
    if (!rec || isEmpty(rec.value)) state = 'missing';
    else if (f.decision && !isDecided(decisions, f.decision)) state = 'decision-pending';
    else if (allStrings(rec.value).some(s => PLACEHOLDER.test(s.value))) state = 'placeholder';
    else if (privacyRules.forbiddenSources.some(s => String(rec.source || '').toLowerCase().includes(s))) state = 'forbidden-source';
    else if (!rec.approved_by || !rec.approved_on) state = 'unapproved';
    else if (rec.approver_role && rec.approver_role !== f.approver) state = 'wrong-approver';
    const s = { name: f.name, required: f.required, approver: f.approver, highRisk: f.highRisk, decision: f.decision || null, state };
    states.push(s);
    const blocking = f.required || state !== 'missing';
    if (state !== 'approved' && blocking) {
      const sev = state === 'decision-pending' ? 'blocker' : 'error';
      issues.push(issue(sev, `field-${state}`, `${page.id}.${f.name}: ${state}${f.decision ? ` (${f.decision})` : ''}${f.highRisk ? ` — needs ${f.approver} approval` : ''}`, { ...at, field: f.name }));
    }
    if (state === 'approved' && rec) {
      const n = Array.isArray(rec.value) ? rec.value.length : null;
      if (f.minItems && n != null && n < f.minItems) issues.push(issue('error', 'field-too-few-items', `${page.id}.${f.name}: ${n} items, needs ${f.minItems}`, { ...at, field: f.name }));
      if (f.maxItems && n != null && n > f.maxItems) issues.push(issue('error', 'field-too-many-items', `${page.id}.${f.name}: ${n} items, maximum ${f.maxItems}`, { ...at, field: f.name }));
      if (f.sourcedItems && Array.isArray(rec.value) && rec.value.some(i => !i.source_url || !i.checked_on)) issues.push(issue('error', 'field-unsourced', `${page.id}.${f.name}: every item needs source_url and checked_on`, { ...at, field: f.name }));
      if (f.maxWords && typeof rec.value === 'string' && rec.value.split(/\s+/).length > f.maxWords) issues.push(issue('error', 'field-too-long', `${page.id}.${f.name}: over ${f.maxWords} words`, { ...at, field: f.name }));
      if (f.placeholderDataOnly && rec.sample_data !== 'invented') issues.push(issue('error', 'field-real-data-sample', `${page.id}.${f.name}: sample must be declared as invented placeholder data`, { ...at, field: f.name }));
    }
  }
  issues.push(...scanPrivacy(content, privacyRules).map(i => ({ ...i, ...at })));
  return { fields: states, issues };
}

/**
 * Generate one page's render model.
 * ctx: { site, decisions, templates, rules (links.json), pages, privacyRules, releasedIds }
 * mode: 'draft' (local preview, noindex) | 'release' (needs D0, no fixtures, no pending decisions)
 */
export function generatePage(page, content, ctx, mode = 'draft') {
  const at = { pageId: page.id };
  const refuse = (issues) => ({ ok: false, pageId: page.id, issues, model: null });
  if (page.kind !== 'page') return refuse([issue('error', 'gen-not-a-page', `${page.id} is a route, not a page`, at)]);
  if (page.status !== 'approved') return refuse([issue('error', 'gen-status', `${page.id} is ${page.status} (${page.blockedBy.join(', ') || 'no reason recorded'}); it cannot be generated`, at)]);
  if (page.scope === 'technical-hygiene-only') return refuse([issue('error', 'gen-scope', `${page.id} is approved for technical fixes only, not page generation`, at)]);
  const tpl = ctx.templates.templates[page.template];
  if (!tpl) return refuse([issue('error', 'gen-no-template', `${page.id} has no template`, at)]);
  if (tpl.existingSystem) return refuse([issue('error', 'gen-existing-system', `${page.id} is rendered by the existing job/company system`, at)]);

  const spec = fieldSpecFor(page, ctx.templates);
  const { fields, issues } = checkContent(page, content, spec, ctx);
  if (mode === 'release') {
    if (!isDecided(ctx.decisions, 'D0')) issues.push(issue('blocker', 'gen-architecture-signoff', 'Phase 3 architecture sign-off (D0) is open', at));
    if (content?.fixture) issues.push(issue('error', 'gen-fixture-content', `${page.id}: test fixture content can never be released`, at));
  }
  if (issues.some(i => i.severity === 'error' || i.severity === 'blocker')) return { ok: false, pageId: page.id, issues, fields, model: null };

  const v = (n) => content.fields[n]?.value;
  const released = mode === 'release';
  const meta = buildMetadata({ page, content, site: ctx.site, decisions: ctx.decisions, mode, released });
  const model = {
    pageId: page.id, url: page.url, template: page.template, variant: page.variant || null, journey: page.journey, mode,
    h1: v('h1'), description: v('meta_description'), primaryCta: v('primary_cta'),
    sections: tpl.sections.filter(s => !isEmpty(v(s))).map(s => ({ id: s, value: v(s) })),
    metadata: meta, schema: [], links: null,
    provenance: Object.fromEntries(Object.entries(content.fields).map(([k, r]) => [k, { source: r.source || null, approved_by: r.approved_by, approved_on: r.approved_on }])),
  };
  model.visibleText = [model.h1, ...allStrings(model.sections.map(s => s.value)).map(s => s.value)].join(' \n ');

  // Structured data for this page type.
  const pagesById = new Map(ctx.pages.map(p => [p.id, p]));
  const liveIds = new Set(ctx.pages.filter(p => p.live || ctx.releasedIds?.has(p.id)).map(p => p.id));
  const types = (tpl.variants?.[page.variant?.split(':')[0]]?.schema) || tpl.schema;
  if (page.template === 'T1' && page.id === 'P01') { const o = organization(ctx.site, ctx.decisions); if (o.data) model.schema.push(o.data); model.schema.push(website(ctx.site).data); }
  if (types.includes('AboutPage')) model.schema.push(webPage(page, model, ctx.site, 'AboutPage'));
  else if (types.includes('Article')) model.schema.push(article(page, content.fields, ctx.site, model));
  else if (types.includes('Service')) model.schema.push(service(page, content.fields, ctx.site, ctx.decisions));
  else model.schema.push(webPage(page, model, ctx.site));
  const bc = breadcrumb(page, { pagesById, parents: ctx.rules.parents, liveIds, site: ctx.site, nameOf: (p) => (p.id === page.id ? model.h1 : p.name.replace(/ \(.*\)$/, '')) });
  if (bc) model.schema.push(bc);
  return { ok: true, pageId: page.id, issues, fields, model };
}

/** Near-duplicate detection across generated pages. */
export function findDuplicatePages(models, { threshold = 0.6 } = {}) {
  const out = [];
  for (let i = 0; i < models.length; i++) for (let j = i + 1; j < models.length; j++) {
    const a = models[i], b = models[j];
    if (a.url === b.url) out.push(issue('error', 'dup-url', `${a.pageId} and ${b.pageId} share URL ${a.url}`));
    if (norm(a.h1) === norm(b.h1)) out.push(issue('error', 'dup-h1', `${a.pageId} and ${b.pageId} share the same H1`));
    const sim = jaccard(wordShingles(a.visibleText), wordShingles(b.visibleText));
    if (sim >= threshold) out.push(issue('error', 'dup-body', `${a.pageId} and ${b.pageId} body text is ${(sim * 100).toFixed(0)}% similar (limit ${threshold * 100}%)`));
  }
  return out;
}
