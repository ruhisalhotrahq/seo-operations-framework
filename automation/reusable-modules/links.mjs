// Internal linking: plan links from the hierarchy rules, then validate what a page actually links to.
import { canonicalUrl, isDecided, resolveRoute } from './indexing.mjs';

const issue = (severity, code, message, extra = {}) => ({ severity, code, message, ...extra });

/** Which pages are reachable by users right now: live today, or released by this pipeline. */
export const liveSet = (pages, releasedIds = new Set()) => new Set(pages.filter(p => p.kind === 'page' && (p.live || releasedIds.has(p.id))).map(p => p.id));

/**
 * Plan nav, footer, breadcrumb parent and contextual links for every live page.
 * Links to pages that aren't live are left out and reported as 'deferred' so nothing points at an unreleased page.
 */
export function planLinks({ pages, rules, decisions, releasedIds = new Set() }) {
  const live = liveSet(pages, releasedIds);
  const byId = new Map(pages.map(p => [p.id, p]));
  const keep = (item) => live.has(item.target) && (!item.decision || isDecided(decisions, item.decision));
  const nav = rules.nav.filter(keep);
  const footer = rules.footer.filter(keep);
  const plan = {};
  for (const id of live) {
    const r = rules.contextual[id] || { required: [], optional: [] };
    const want = [...r.required, ...r.optional];
    plan[id] = {
      url: byId.get(id).url,
      parent: rules.parents[id] && live.has(rules.parents[id]) ? rules.parents[id] : (rules.parents[id] ? null : undefined),
      contextual: want.filter(t => live.has(t)),
      deferred: want.filter(t => !live.has(t)),
      missingRequired: r.required.filter(t => !live.has(t)),
      nav: nav.map(n => n.target), footer: footer.map(n => n.target),
    };
  }
  return plan;
}

/** Orphans: live indexable pages with no inbound link from another live page, or unreachable from the root. */
export function findOrphans(linksByPage, { pages, root = 'P01', releasedIds = new Set() }) {
  const live = liveSet(pages, releasedIds);
  const indexable = pages.filter(p => live.has(p.id) && p.indexTarget === true && !p.dynamic && p.status === 'approved').map(p => p.id);
  const inbound = new Map(indexable.map(id => [id, 0]));
  const edges = new Map();
  for (const [from, l] of Object.entries(linksByPage)) {
    const targets = new Set([...(l.contextual || []), ...(l.nav || []), ...(l.footer || [])]);
    edges.set(from, targets);
    for (const t of targets) if (t !== from && inbound.has(t)) inbound.set(t, inbound.get(t) + 1);
  }
  const seen = new Set([root]); const queue = [root];
  while (queue.length) for (const t of edges.get(queue.shift()) || []) if (!seen.has(t)) { seen.add(t); queue.push(t); }
  return indexable.filter(id => id !== root && (inbound.get(id) === 0 || !seen.has(id)));
}

/**
 * Validate the hrefs found on one page (from a render model or crawled HTML).
 * ctx: { pages, site, rules, releasedIds, journeyOf }
 * links: [{ href, placement: 'contextual'|'nav'|'footer' }]
 */
export function validatePageLinks(pageId, links, { pages, site, rules, releasedIds = new Set() }) {
  const out = []; const at = { pageId };
  const byId = new Map(pages.map(p => [p.id, p]));
  const page = byId.get(pageId);
  const live = liveSet(pages, releasedIds);
  const byCanonical = new Map(pages.filter(p => p.kind === 'page' && !p.dynamic).map(p => [canonicalUrl(p.url, site), p.id]));
  const jr = rules.journeyRules;
  const contextualTargets = [];

  for (const l of links) {
    let u; try { u = new URL(l.href, site.origin); } catch { out.push(issue('error', 'link-malformed', `Malformed href "${l.href}"`, at)); continue; }
    if (u.host !== new URL(site.origin).host) continue; // external links are out of scope here
    const res = resolveRoute(u.toString(), { pages, site, releasedIds, catchAllReplaced: true });
    const targetId = res.routeId;
    const target = targetId ? byId.get(targetId) : null;
    if (res.status === 404 || res.status === 410 || (target && target.kind === 'page' && !target.dynamic && !live.has(target.id))) out.push(issue('error', 'link-broken', `Link to ${l.href} goes nowhere (${res.status === 404 || res.status === 410 ? res.status : 'page not released'})`, at));
    else if (res.status === 301 || (target?.kind === 'route' && target.redirectTo)) out.push(issue('error', 'link-to-redirect', `Link to legacy URL ${l.href}; link to ${target?.redirectTo || res.location} instead`, at));
    if (target && rules.neverLinkContextually.includes(target.id) && l.placement === 'contextual') out.push(issue('error', 'link-to-app-route', `Contextual link to application route ${l.href}`, at));
    if (target?.kind === 'page' && !target.dynamic) {
      if (u.search && canonicalUrl(u.toString(), site) !== u.toString()) out.push(issue('warning', 'link-non-canonical', `Link ${l.href} carries parameters; link to ${canonicalUrl(u.toString(), site)}`, at));
    }
    if (target?.id === pageId && l.placement === 'contextual') out.push(issue('warning', 'link-self', `Page links to itself (${l.href})`, at));
    if (l.placement === 'contextual' && target) {
      contextualTargets.push(target.id);
      const allowedCross = (jr.crossAudienceAllowed || {})[pageId] || [];
      const separate = jr.separateJourneys || [];
      const banned = ((jr.mustNotLinkTo || {})[page?.journey] || []).includes(target.id);
      const crosses = separate.includes(page?.journey) && separate.includes(target.journey) && page.journey !== target.journey;
      if ((banned || crosses) && !allowedCross.includes(target.id)) out.push(issue('error', 'link-journey-mix', `${page.journey} page ${pageId} links to ${target.journey} page ${target.id}`, at));
    }
  }
  if (rules.guidePages.includes(pageId)) {
    const products = new Set(contextualTargets.filter(t => rules.productPages.includes(t)));
    if (products.size > rules.maxProductLinksFromGuide) out.push(issue('error', 'link-guide-products', `Guide ${pageId} links to ${products.size} product pages; rule is one`, at));
  }
  for (const req of rules.contextual[pageId]?.required || []) if (live.has(req) && !contextualTargets.includes(req)) out.push(issue('error', 'link-required-missing', `${pageId} is missing required link to ${req}`, at));
  return out;
}
