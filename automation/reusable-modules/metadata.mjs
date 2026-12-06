// Page titles, meta descriptions, canonical, Open Graph and robots: building and validating.
// Titles and descriptions are never written by the code. They come from approved content fields;
// the code assembles, normalises and checks them.
import { canonicalUrl, validateCanonical, robotsDirective, isDecided } from './indexing.mjs';
import { norm, containsPhrase } from './lib/text.mjs';

const issue = (severity, code, message, extra = {}) => ({ severity, code, message, ...extra });
const PLACEHOLDER = /\b(tbd|todo|lorem|ipsum|xxx|placeholder|untitled)\b|\{\{|\[\[/i;

const decidedValue = (field, decisions) =>
  field?.decision ? (isDecided(decisions, field.decision) ? field.value : null) : field?.value ?? null;

/** Build the metadata record for one page from its approved content. */
export function buildMetadata({ page, content, site, decisions, mode = 'release', released = false }) {
  const f = (name) => content?.fields?.[name]?.value ?? null;
  const suffix = decidedValue(site.brand.titleSuffix, decisions);
  const pending = [];
  if (site.brand.titleSuffix.decision && !isDecided(decisions, site.brand.titleSuffix.decision)) pending.push(site.brand.titleSuffix.decision);
  let title = f('meta_title');
  if (title && suffix && !containsPhrase(title, suffix)) title = `${title}${site.titleSeparator}${suffix}`;
  const canonical = canonicalUrl(page.url, site);
  const robots = robotsDirective(page, { mode, released });
  const ogImage = content?.fields?.og_image?.value ?? null;
  return {
    pageId: page.id,
    url: page.url,
    title,
    description: f('meta_description'),
    h1: f('h1'),
    canonical,
    robots: robots.directive,
    openGraph: {
      type: page.template === 'T5' || page.template === 'T6' ? 'article' : 'website',
      url: canonical,
      title,
      description: f('meta_description'),
      siteName: decidedValue(site.brand.ogSiteName, decisions),
      images: ogImage ? [ogImage] : [],
    },
    pendingDecisions: pending,
  };
}

/** Shape expected by Next.js App Router `export const metadata` / `generateMetadata`. */
export function toNextMetadata(m) {
  const [index, follow] = (m.robots || 'noindex, nofollow').split(',').map(s => s.trim());
  return {
    title: m.title,
    description: m.description,
    alternates: { canonical: m.canonical },
    robots: { index: index === 'index', follow: follow !== 'nofollow' },
    openGraph: { type: m.openGraph.type, url: m.openGraph.url, title: m.openGraph.title, description: m.openGraph.description, ...(m.openGraph.siteName ? { siteName: m.openGraph.siteName } : {}), ...(m.openGraph.images.length ? { images: m.openGraph.images } : {}) },
  };
}

/**
 * Validate a set of metadata records together.
 * ctx: { site, pages (pages.json entries), excludedKeywords, releasedIds }
 */
export function validateMetadataSet(records, { site, pages, excludedKeywords = [], releasedIds = new Set() }) {
  const out = [];
  const byId = new Map(pages.map(p => [p.id, p]));
  const [tMin, tMax] = site.editorialGuidance.titleChars;
  const [dMin, dMax] = site.editorialGuidance.descriptionChars;
  const seen = { title: new Map(), description: new Map(), canonical: new Map(), h1: new Map() };

  for (const m of records) {
    const page = byId.get(m.pageId);
    const at = { pageId: m.pageId };
    if (!page) { out.push(issue('error', 'meta-unknown-page', `${m.pageId} is not in the URL map`, at)); continue; }
    for (const k of ['title', 'description', 'canonical', 'robots']) if (!m[k]) out.push(issue('error', `meta-missing-${k}`, `${m.pageId} has no ${k}`, at));
    for (const k of ['title', 'description', 'h1']) if (m[k] && PLACEHOLDER.test(m[k])) out.push(issue('error', 'meta-placeholder', `${m.pageId} ${k} contains placeholder text: "${m[k]}"`, at));

    // Uniqueness across the set.
    for (const k of ['title', 'description', 'canonical', 'h1']) {
      if (!m[k]) continue;
      const key = k === 'canonical' ? m[k] : norm(m[k]);
      if (seen[k].has(key)) out.push(issue('error', `meta-duplicate-${k}`, `${m.pageId} has the same ${k} as ${seen[k].get(key)}`, at));
      else seen[k].set(key, m.pageId);
    }

    // Canonical and Open Graph consistency.
    if (m.canonical) out.push(...validateCanonical(page.url, m.canonical, site).map(i => ({ ...i, ...at })));
    if (m.openGraph?.url && m.canonical && m.openGraph.url !== m.canonical) out.push(issue('error', 'meta-og-url-conflict', `${m.pageId} og:url ${m.openGraph.url} differs from canonical ${m.canonical}`, at));
    if (m.openGraph?.title && m.title && m.openGraph.title !== m.title) out.push(issue('warning', 'meta-og-title-differs', `${m.pageId} og:title differs from title`, at));

    // Robots must match the page's rules.
    const expected = robotsDirective(page, { released: releasedIds.has(page.id) }).directive;
    if (m.robots && expected && m.robots !== expected && !(m.robots.startsWith('noindex') && expected.startsWith('noindex'))) out.push(issue('error', 'meta-robots-conflict', `${m.pageId} robots "${m.robots}" but rules require "${expected}"`, at));

    // Keyword rules: conditional keywords not targeted; excluded keywords never targeted.
    const text = [m.title, m.description, m.h1].filter(Boolean).join(' \n ');
    for (const ck of page.conditionalKeywords || []) if (ck.keyword && containsPhrase(text, ck.keyword)) out.push(issue('error', 'meta-conditional-keyword', `${m.pageId} targets "${ck.keyword}" but ${ck.decision} is open`, at));
    let stripped = text; for (const a of page.allowedKeywords || []) stripped = norm(stripped).replaceAll(norm(a), ' ');
    for (const ex of excludedKeywords) if (containsPhrase(stripped, ex.keyword)) out.push(issue('error', 'meta-excluded-keyword', `${m.pageId} uses excluded search phrase "${ex.keyword}" (${ex.cluster})`, at));

    // Editorial guidance (warnings only).
    if (m.title && (m.title.length < tMin || m.title.length > tMax)) out.push(issue('warning', 'meta-title-length', `${m.pageId} title is ${m.title.length} characters (guidance ${tMin}-${tMax})`, at));
    if (m.description && (m.description.length < dMin || m.description.length > dMax)) out.push(issue('warning', 'meta-description-length', `${m.pageId} description is ${m.description.length} characters (guidance ${dMin}-${dMax})`, at));
    const pk = page.primaryKeyword?.keyword;
    const pkConditional = (page.conditionalKeywords || []).some(c => c.keyword === pk);
    if (pk && !pkConditional && m.title && !containsPhrase(m.title, pk) && !containsPhrase(m.h1 || '', pk)) out.push(issue('warning', 'meta-primary-keyword-absent', `${m.pageId} title/H1 don't contain primary keyword "${pk}"`, at));
    for (const d of m.pendingDecisions || []) out.push(issue('blocker', 'meta-decision-pending', `${m.pageId} brand suffix / site name waits on ${d}`, at));
  }
  return out;
}
