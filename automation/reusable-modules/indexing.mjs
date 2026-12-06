// Canonical URLs, robots directives, robots.txt, XML sitemaps and route status (redirect / 404 / 410).
// Technical logic only: every site-specific value comes from the config passed in.

const issue = (severity, code, message, extra = {}) => ({ severity, code, message, ...extra });

export const isDecided = (decisions, id) => decisions?.[id]?.status === 'decided';

/** Canonical form of a URL for this site. Strips fragments and non-allowed query params, normalises trailing slash. */
export function canonicalUrl(input, site) {
  const u = new URL(input, site.origin);
  const origin = new URL(site.origin);
  u.protocol = origin.protocol; u.host = origin.host; u.hash = '';
  let path = u.pathname.replace(/\/{2,}/g, '/');
  if (!site.trailingSlash && path.length > 1) path = path.replace(/\/+$/, '');
  u.pathname = path;
  const allowed = site.queryParams?.[path] || [];
  const kept = [...u.searchParams.entries()].filter(([k, v]) => allowed.includes(k) && !(k === 'page' && (v === '1' || v === '')));
  kept.sort(([a], [b]) => a.localeCompare(b));
  u.search = kept.length ? '?' + new URLSearchParams(kept).toString() : '';
  return u.toString().replace(/\/$/, path === '/' ? '/' : '');
}

/** Checks a declared canonical against the page it sits on. */
export function validateCanonical(pageUrl, declared, site) {
  const out = [];
  if (!declared) return [issue('error', 'canonical-missing', `No canonical on ${pageUrl}`)];
  let u;
  try { u = new URL(declared); } catch { return [issue('error', 'canonical-not-absolute', `Canonical is not an absolute URL: ${declared}`)]; }
  const origin = new URL(site.origin);
  if (u.protocol !== origin.protocol) out.push(issue('error', 'canonical-protocol', `Canonical must use ${origin.protocol}: ${declared}`));
  if (u.host !== origin.host) out.push(issue('error', 'canonical-host', `Canonical points to another host: ${declared}`));
  if (u.hash) out.push(issue('error', 'canonical-fragment', `Canonical contains a #fragment: ${declared}`));
  const expected = canonicalUrl(pageUrl, site);
  if (declared !== expected) out.push(issue('error', 'canonical-mismatch', `Canonical ${declared} should be ${expected}`, { expected }));
  if (/[A-Z]/.test(u.pathname)) out.push(issue('warning', 'canonical-uppercase', `Uppercase letters in canonical path: ${declared}`));
  return out;
}

/**
 * Robots meta directive for a page.
 * Returns { directive, action } where action is 'set' or 'leave-unchanged' (application routes we must not touch).
 */
export function robotsDirective(page, { released = false, mode = 'release', jobQualifies = null } = {}) {
  if (page.kind === 'route' && page.status !== 'approved') return { action: 'leave-unchanged', directive: null, reason: `${page.status === 'blocked' ? 'Blocked' : 'Conditional'} route: not modified until ${(page.blockedBy || []).join(', ') || 'its dependency'} is resolved` };
  if (page.status === 'excluded') return { action: 'set', directive: 'noindex', reason: 'Excluded' };
  if ((page.blockedBy || []).includes('D10')) return { action: 'set', directive: 'noindex', reason: 'Privacy decision D10 open: never indexed' };
  if (mode === 'draft') return { action: 'set', directive: 'noindex, nofollow', reason: 'Draft preview' };
  if (page.indexTarget !== true) return { action: 'set', directive: 'noindex', reason: 'Not an indexable page in the URL map' };
  if (page.status !== 'approved') return { action: 'set', directive: 'noindex', reason: `Status is ${page.status}` };
  if (jobQualifies === false) return { action: 'set', directive: 'noindex', reason: 'Job fails gate G-JOB' };
  if (!released && !page.live) return { action: 'set', directive: 'noindex', reason: 'Not released' };
  return { action: 'set', directive: 'index, follow', reason: 'Approved, released, indexable' };
}

/** Pages eligible for the XML sitemap. Returns [{ id, loc, lastmod }]. */
export function sitemapEntries(pages, site, { releasedIds = new Set(), lastmod = {} } = {}) {
  return pages
    .filter(p => p.kind === 'page' && !p.dynamic)
    .filter(p => robotsDirective(p, { released: releasedIds.has(p.id) }).directive === 'index, follow')
    .map(p => ({ id: p.id, loc: canonicalUrl(p.url, site), lastmod: lastmod[p.id] || null }));
}

export function sitemapXml(entries) {
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const body = entries.map(e => `  <url>\n    <loc>${esc(e.loc)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ''}\n  </url>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function parseSitemapLocs(xml) {
  return [...xml.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => ({
    loc: (m[1].match(/<loc>(.*?)<\/loc>/) || [])[1]?.replace(/&amp;/g, '&'),
    lastmod: (m[1].match(/<lastmod>(.*?)<\/lastmod>/) || [])[1] || null,
  }));
}

/** Validates sitemap entries against page rules: wrong host, params, non-canonical, noindex, blocked, privacy, duplicates, dates. */
export function validateSitemap(entries, pages, site, { releasedIds = new Set(), today = new Date().toISOString().slice(0, 10), disallow = [] } = {}) {
  const out = []; const seen = new Set();
  const byCanonical = new Map(pages.filter(p => p.kind === 'page').map(p => [canonicalUrl(p.url, site), p]));
  for (const e of entries) {
    if (seen.has(e.loc)) out.push(issue('error', 'sitemap-duplicate', `Duplicate sitemap URL ${e.loc}`));
    seen.add(e.loc);
    let u; try { u = new URL(e.loc); } catch { out.push(issue('error', 'sitemap-bad-url', `Not an absolute URL: ${e.loc}`)); continue; }
    if (u.host !== new URL(site.origin).host) out.push(issue('error', 'sitemap-host', `Other host in sitemap: ${e.loc}`));
    if (canonicalUrl(e.loc, site) !== e.loc) out.push(issue('error', 'sitemap-not-canonical', `Sitemap URL is not canonical: ${e.loc}`));
    if (disallow.some(d => u.pathname.startsWith(d))) out.push(issue('error', 'sitemap-disallowed', `Sitemap URL is blocked by robots.txt: ${e.loc}`));
    const page = byCanonical.get(e.loc);
    if (!page) out.push(issue('error', 'sitemap-unknown-page', `Sitemap URL is not a page in the URL map: ${e.loc}`));
    else {
      const d = robotsDirective(page, { released: releasedIds.has(page.id) });
      if (d.directive !== 'index, follow') out.push(issue('error', 'sitemap-noindex-page', `${page.id} is in the sitemap but is ${d.directive || 'not managed'} (${d.reason})`, { pageId: page.id }));
    }
    if (e.lastmod && (!/^\d{4}-\d{2}-\d{2}/.test(e.lastmod) || e.lastmod.slice(0, 10) > today)) out.push(issue('error', 'sitemap-lastmod', `Invalid or future lastmod ${e.lastmod} for ${e.loc}`));
  }
  return out;
}

/**
 * Proposed robots.txt. Lines for blocked routes are kept exactly as they are live today; a disallow is only
 * removed when the route's status is 'approved' (its engineering dependency verified).
 */
export function buildRobotsTxt(site, pages) {
  const byPath = new Map(pages.map(p => [p.url, p]));
  const disallow = site.currentRobotsTxt.disallow.filter(path => {
    const p = byPath.get(path);
    return !(p && p.status === 'approved');
  });
  return ['User-agent: *', ...disallow.map(d => `Disallow: ${d}`), '', `Sitemap: ${new URL('/sitemap.xml', site.origin)}`, ''].join('\n');
}

export function parseRobotsTxt(txt) {
  const disallow = []; const sitemaps = []; const other = [];
  for (const raw of txt.split('\n')) {
    const line = raw.replace(/#.*/, '').trim(); if (!line) continue;
    const [k, ...rest] = line.split(':'); const v = rest.join(':').trim();
    if (/^disallow$/i.test(k)) { if (v) disallow.push(v); } else if (/^sitemap$/i.test(k)) sitemaps.push(v); else other.push(k.toLowerCase());
  }
  return { disallow, sitemaps, other };
}

/** robots.txt must not block indexable pages; flags blocked routes whose noindex can't be seen. */
export function validateRobotsTxt(txt, pages, site, { releasedIds = new Set() } = {}) {
  const out = []; const r = parseRobotsTxt(txt);
  if (!r.sitemaps.length) out.push(issue('error', 'robots-no-sitemap', 'robots.txt has no Sitemap line'));
  if (r.other.includes('host')) out.push(issue('warning', 'robots-host', 'Host: directive is ignored by Google'));
  for (const p of pages.filter(p => p.kind === 'page' && !p.dynamic)) {
    const path = new URL(p.url, site.origin).pathname;
    const blockedBy = r.disallow.find(d => path.startsWith(d));
    if (!blockedBy) continue;
    const d = robotsDirective(p, { released: releasedIds.has(p.id) });
    if (d.directive === 'index, follow') out.push(issue('error', 'robots-blocks-indexable', `robots.txt "Disallow: ${blockedBy}" blocks indexable page ${p.id} ${p.url}`, { pageId: p.id }));
  }
  for (const p of pages.filter(p => p.kind === 'route' && p.status === 'blocked')) {
    if (r.disallow.includes(p.url)) out.push(issue('info', 'robots-blocked-route-kept', `${p.id} ${p.url} keeps its Disallow line until ${p.blockedBy.join(', ')} is resolved; any noindex on it stays invisible to crawlers`));
  }
  return out;
}

/**
 * Decides the HTTP response for a requested URL, as middleware would.
 * ctx: { pages, site, retired: Set<path>, catchAllReplaced: bool }
 * Returns { status, location?, routeId?, reason }.
 */
export function resolveRoute(requestUrl, { pages, site, retired = new Set(), catchAllReplaced = false, releasedIds = new Set() }) {
  const u = new URL(requestUrl, site.origin);
  const path = !site.trailingSlash && u.pathname.length > 1 ? u.pathname.replace(/\/+$/, '') : u.pathname;
  // 1. Query-string legacy routes (e.g. /?for=second-audience).
  for (const r of pages.filter(p => p.kind === 'route' && p.url.includes('?'))) {
    const ru = new URL(r.url, site.origin);
    if (ru.pathname !== path) continue;
    const match = [...ru.searchParams.entries()].every(([k, v]) => u.searchParams.get(k) === v);
    if (!match) continue;
    if (r.status === 'approved' && r.redirectTo) return { status: 301, location: canonicalUrl(r.redirectTo, site), routeId: r.id, reason: 'Legacy query URL' };
    return { status: 'unchanged', routeId: r.id, reason: `${r.id} is ${r.status} (${(r.blockedBy || []).join(', ')}): current behaviour kept` };
  }
  // 2. Path legacy routes and app routes.
  const route = pages.find(p => p.kind === 'route' && p.url === path);
  if (route) {
    if (route.status === 'approved' && route.redirectTo) return { status: 301, location: canonicalUrl(route.redirectTo, site), routeId: route.id, reason: 'Legacy URL' };
    if (route.targetStatus && catchAllReplaced) return { status: route.targetStatus, routeId: route.id, reason: 'Retired path' };
    return { status: 'unchanged', routeId: route.id, reason: `${route.id} is ${route.status}: not modified` };
  }
  // 3. Known pages.
  const page = pages.find(p => p.kind === 'page' && !p.dynamic && p.url === path);
  if (page) {
    if (page.live || releasedIds.has(page.id)) return { status: 200, routeId: page.id, reason: 'Page' };
    return catchAllReplaced ? { status: 404, routeId: page.id, reason: `${page.id} not released yet` } : { status: 'unchanged', routeId: page.id, reason: 'Not released; current catch-all behaviour applies' };
  }
  const dyn = pages.find(p => p.dynamic && new RegExp('^' + p.url.replace(':id', '[^/]+') + '$').test(path));
  if (dyn) return { status: 'app', routeId: dyn.id, reason: 'Dynamic page: status decided by its own lifecycle (see jobResponse)' };
  if (retired.has(path)) return { status: 410, reason: 'Retired content' };
  return catchAllReplaced ? { status: 404, reason: 'Unknown path' } : { status: 'unchanged', reason: 'Unknown path; catch-all replacement (R08) is blocked, current 3xx-to-home behaviour remains' };
}

/** HTTP response for a job detail URL under gate G-JOB (lifecycle part). */
export function jobResponse(job, { now = new Date(), graceDays = 30 } = {}) {
  if (!job) return { status: 404 };
  const closed = job.status === 'closed' || (job.validThrough && new Date(job.validThrough) < now);
  if (!closed) return { status: 200 };
  const closedOn = new Date(job.closedOn || job.validThrough);
  const days = (now - closedOn) / 86400000;
  if (days <= graceDays) return { status: 200, robots: 'noindex', reason: 'Closed recently: kept for users, removed from search' };
  return job.replacementUrl ? { status: 301, location: job.replacementUrl } : { status: 410, reason: 'Closed job' };
}
