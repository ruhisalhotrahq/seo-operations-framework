// Release gate: every check a page must pass before it may be released (Phase 5 publishes; this only decides).
import { validateMetadataSet } from './metadata.mjs';
import { validateSchema } from './schema.mjs';
import { planLinks, validatePageLinks, findOrphans } from './links.mjs';
import { sitemapEntries, validateSitemap, buildRobotsTxt, validateRobotsTxt, parseRobotsTxt, isDecided } from './indexing.mjs';
import { findDuplicatePages } from './generate.mjs';
import { scanPrivacy } from './privacy.mjs';

/** Links a render model will contain: contextual links from the plan plus nav/footer. */
export function renderedLinks(pageId, plan, pages) {
  const urlOf = (id) => pages.find(p => p.id === id)?.url;
  const p = plan[pageId] || { contextual: [], nav: [], footer: [] };
  return [
    ...p.contextual.map(id => ({ href: urlOf(id), placement: 'contextual' })),
    ...p.nav.map(id => ({ href: urlOf(id), placement: 'nav' })),
    ...p.footer.map(id => ({ href: urlOf(id), placement: 'footer' })),
  ];
}

/**
 * Validate a candidate release: the generated models plus the rest of the site as it would be.
 * ctx: { site, decisions, pages, rules, templates, excludedKeywords, privacyRules, today }
 */
export function validateRelease(models, ctx) {
  const releasedIds = new Set(models.map(m => m.pageId));
  const byId = new Map(ctx.pages.map(p => [p.id, p]));
  const issues = [];
  const add = (list, stage) => issues.push(...list.map(i => ({ stage, ...i })));

  // 1. Status: nothing conditional, blocked or excluded slips through.
  for (const m of models) {
    const p = byId.get(m.pageId);
    if (!p) add([{ severity: 'error', code: 'release-unknown-page', message: `${m.pageId} not in URL map`, pageId: m.pageId }], 'status');
    else if (p.status !== 'approved') add([{ severity: 'error', code: 'release-status', message: `${m.pageId} is ${p.status}; it cannot be released`, pageId: m.pageId }], 'status');
    if (m.mode !== 'release') add([{ severity: 'error', code: 'release-draft-model', message: `${m.pageId} was generated in ${m.mode} mode`, pageId: m.pageId }], 'status');
  }
  if (!isDecided(ctx.decisions, 'D0')) add([{ severity: 'blocker', code: 'release-d0', message: 'Phase 3 architecture sign-off (D0) is open' }], 'status');

  // 2. Metadata as a set.
  add(validateMetadataSet(models.map(m => m.metadata), { ...ctx, releasedIds }), 'metadata');

  // 3. Schema against the visible page.
  for (const m of models) {
    const allowed = ['Organization', 'WebSite', 'WebPage', 'AboutPage', 'Article', 'Service', 'BreadcrumbList'];
    for (const s of m.schema) add(validateSchema(s, { site: ctx.site, visibleText: m.visibleText, allowedTypes: allowed }).map(i => ({ ...i, pageId: m.pageId })), 'schema');
  }

  // 4. Internal links and orphans.
  const plan = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: ctx.decisions, releasedIds });
  for (const m of models) {
    const links = m.links || renderedLinks(m.pageId, plan, ctx.pages);
    add(validatePageLinks(m.pageId, links, { pages: ctx.pages, site: ctx.site, rules: ctx.rules, releasedIds }), 'links');
  }
  for (const o of findOrphans(plan, { pages: ctx.pages, releasedIds })) if (releasedIds.has(o)) add([{ severity: 'error', code: 'link-orphan', message: `${o} would have no internal links pointing to it`, pageId: o }], 'links');

  // 5. Sitemap and robots consistency for the site after release.
  const robotsTxt = buildRobotsTxt(ctx.site, ctx.pages);
  const entries = sitemapEntries(ctx.pages, ctx.site, { releasedIds });
  add(validateSitemap(entries, ctx.pages, ctx.site, { releasedIds, today: ctx.today, disallow: parseRobotsTxt(robotsTxt).disallow }), 'sitemap');
  add(validateRobotsTxt(robotsTxt, ctx.pages, ctx.site, { releasedIds }).filter(i => i.severity !== 'info'), 'robots');
  for (const m of models) if (!entries.some(e => e.id === m.pageId) && byId.get(m.pageId)?.indexTarget === true) add([{ severity: 'error', code: 'sitemap-missing-page', message: `${m.pageId} is indexable but not in the sitemap`, pageId: m.pageId }], 'sitemap');

  // 6. Privacy across everything that would be published.
  for (const m of models) add(scanPrivacy({ sections: m.sections, schema: m.schema, metadata: m.metadata }, ctx.privacyRules).map(i => ({ ...i, pageId: m.pageId })), 'privacy');

  // 7. Duplicates.
  add(findDuplicatePages(models), 'duplicates');

  const count = (s) => issues.filter(i => i.severity === s).length;
  return { pass: count('error') === 0 && count('blocker') === 0, errors: count('error'), blockers: count('blocker'), warnings: count('warning'), issues, sitemap: entries, robotsTxt, linkPlan: plan };
}
