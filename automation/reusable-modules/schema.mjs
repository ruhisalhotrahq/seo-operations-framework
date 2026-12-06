// Structured data (schema.org JSON-LD) generators and validator.
// Principle: only properties backed by an approved fact that is visible on the page. No ratings, reviews,
// prices, availability or other unsupported properties are ever produced.
import { canonicalUrl, isDecided } from './indexing.mjs';
import { norm } from './lib/text.mjs';

const issue = (severity, code, message, extra = {}) => ({ severity, code, message, ...extra });
const approved = (f) => f && f.value != null && f.approved_by != null;

export const orgId = (site) => `${new URL('/', site.origin)}#organization`;
export const websiteId = (site) => `${new URL('/', site.origin)}#website`;

/** Organization. Withholds every property whose fact is unapproved or waits on a decision. */
export function organization(site, decisions) {
  const b = site.brand; const withheld = [];
  if (!approved(b.legalName)) return { data: null, withheld: ['Organization (legalName not approved)'] };
  const data = { '@context': 'https://schema.org', '@type': 'Organization', '@id': orgId(site), name: b.companyName.value, legalName: b.legalName.value, url: new URL('/', site.origin).toString() };
  if (approved(b.logoUrl)) data.logo = b.logoUrl.value; else withheld.push('logo');
  if (approved(b.sameAs)) data.sameAs = b.sameAs.value; else withheld.push('sameAs');
  if (b.alternateNames?.decision && isDecided(decisions, b.alternateNames.decision) && b.alternateNames.value) data.alternateName = b.alternateNames.value; else withheld.push(`alternateName (${b.alternateNames?.decision || 'unapproved'})`);
  return { data, withheld };
}

export function website(site) {
  return { data: { '@context': 'https://schema.org', '@type': 'WebSite', '@id': websiteId(site), name: site.brand.companyName.value, url: new URL('/', site.origin).toString(), publisher: { '@id': orgId(site) } }, withheld: ['potentialAction (no site search exists)'] };
}

/** BreadcrumbList using only ancestors that are live or released pages. */
export function breadcrumb(page, { pagesById, parents, liveIds, site, nameOf }) {
  const chain = []; let cur = page.id;
  while (cur) { const p = pagesById.get(cur); if (p && (liveIds.has(cur) || cur === page.id)) chain.unshift(p); cur = parents[cur]; }
  if (chain.length < 2) return null;
  return { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: chain.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: nameOf(p), item: canonicalUrl(p.url, site) })) };
}

export function webPage(page, model, site, type = 'WebPage') {
  return { '@context': 'https://schema.org', '@type': type, '@id': `${canonicalUrl(page.url, site)}#webpage`, url: canonicalUrl(page.url, site), name: model.h1, ...(model.description ? { description: model.description } : {}), isPartOf: { '@id': websiteId(site) }, ...(type === 'AboutPage' ? { about: { '@id': orgId(site) } } : {}) };
}

/** Service: only for the service variant. areaServed only when the market decision is recorded. */
export function service(page, fields, site, decisions) {
  const d = { '@context': 'https://schema.org', '@type': 'Service', name: fields.product_name?.value, description: fields.one_line_definition?.value, provider: { '@id': orgId(site) }, url: canonicalUrl(page.url, site) };
  if (fields.market?.value && isDecided(decisions, 'D1')) d.areaServed = fields.market.value;
  return d;
}

export function article(page, fields, site, model) {
  const a = fields.author?.value;
  return { '@context': 'https://schema.org', '@type': 'Article', headline: model.h1, description: model.description, mainEntityOfPage: canonicalUrl(page.url, site), datePublished: fields.published_date?.value, dateModified: fields.last_reviewed?.value || fields.published_date?.value, author: a ? { '@type': 'Person', name: a.name, ...(a.url ? { url: a.url } : {}) } : undefined, publisher: { '@id': orgId(site) }, ...(fields.og_image?.value ? { image: fields.og_image.value } : {}) };
}

// ---------- Jobs (gate G-JOB) ----------
const PLACEHOLDER_TITLE = [/^untitled/i, /^SR_/, /_[0-9a-f]{8}-[0-9a-f]{4}/i, /^(job|role|position|test)\s*\d*$/i, /^[A-Za-z]+_[A-Za-z0-9_-]+$/];
export const EMPLOYMENT_TYPES = ['FULL_TIME', 'PART_TIME', 'CONTRACTOR', 'TEMPORARY', 'INTERN', 'VOLUNTEER', 'PER_DIEM', 'OTHER'];

export function evaluateJob(job, { now = new Date(), minDescriptionChars = 300 } = {}) {
  const reasons = [];
  if (!job.title || PLACEHOLDER_TITLE.some(r => r.test(job.title))) reasons.push('placeholder or missing title');
  if (!job.employer?.name || job.employer.approvedForListing !== true) reasons.push('employer has not approved public listing');
  if (!job.location && !job.remote) reasons.push('no location or remote flag');
  if (job.remote && !job.applicantCountry) reasons.push('remote job without applicant country');
  if (!job.description || job.description.length < minDescriptionChars) reasons.push(`description under ${minDescriptionChars} characters`);
  if (!job.datePosted || isNaN(Date.parse(job.datePosted))) reasons.push('no valid datePosted');
  if (!job.validThrough || isNaN(Date.parse(job.validThrough))) reasons.push('no valid closing date');
  else if (job.validThroughSource !== 'employer') reasons.push('closing date is derived, not a real closing date');
  else if (new Date(job.validThrough) < now) reasons.push('closing date has passed');
  if (job.status && job.status !== 'open') reasons.push(`job status is ${job.status}`);
  if (!/^https:\/\//.test(job.applyUrl || '')) reasons.push('no working https apply link');
  return { qualifies: reasons.length === 0, reasons };
}

export function jobPosting(job, site, opts = {}) {
  const ev = evaluateJob(job, opts);
  if (!ev.qualifies) return { data: null, reasons: ev.reasons };
  const d = { '@context': 'https://schema.org', '@type': 'JobPosting', title: job.title, description: job.description, datePosted: job.datePosted, validThrough: job.validThrough, hiringOrganization: { '@type': 'Organization', name: job.employer.name, ...(job.employer.url ? { sameAs: job.employer.url } : {}) }, url: canonicalUrl(job.url, site) };
  if (job.remote) { d.jobLocationType = 'TELECOMMUTE'; d.applicantLocationRequirements = { '@type': 'Country', name: job.applicantCountry }; }
  if (job.location) d.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: job.location.city, addressCountry: job.location.country } };
  if (job.employmentType && EMPLOYMENT_TYPES.includes(job.employmentType)) d.employmentType = job.employmentType;
  if (job.salary?.providedByEmployer && job.salary.currency && job.salary.min != null && job.salary.unit) d.baseSalary = { '@type': 'MonetaryAmount', currency: job.salary.currency, value: { '@type': 'QuantitativeValue', minValue: job.salary.min, ...(job.salary.max != null ? { maxValue: job.salary.max } : {}), unitText: job.salary.unit } };
  return { data: d, reasons: [] };
}

// ---------- Validation ----------
const REQUIRED = {
  Organization: ['name', 'url'], WebSite: ['name', 'url'], WebPage: ['name', 'url'], AboutPage: ['name', 'url', 'about'],
  BreadcrumbList: ['itemListElement'], Service: ['name', 'provider'], Article: ['headline', 'author', 'datePublished', 'publisher'],
  JobPosting: ['title', 'description', 'datePosted', 'validThrough', 'hiringOrganization'],
};
export const NOT_USED_TYPES = {
  FAQPage: 'Not used: FAQ rich results are limited to well-known government and health sites; markup would add nothing',
  HowTo: 'Not used: HowTo rich results were retired',
  Review: 'Never: no first-party reviews exist', AggregateRating: 'Never: no ratings exist', Product: 'Not used: no approved offers or reviews to support it',
  SoftwareApplication: 'Not used: rich results need ratings and offers that do not exist', ProfilePage: 'Not used by default: personal profiles need explicit privacy approval', Person: 'Only allowed as an Article author',
};
const FORBIDDEN_PROPS = ['aggregateRating', 'review', 'reviewRating', 'ratingValue', 'offers', 'price', 'priceRange', 'availability', 'knowsAbout', 'alumniOf', 'worksFor'];
const VISIBLE_PROPS = { WebPage: ['name'], AboutPage: ['name'], Article: ['headline'], Service: ['name'], JobPosting: ['title'] };

function walk(node, fn, path = '$', parentType = null, parentKey = null) {
  if (Array.isArray(node)) return node.forEach((n, i) => walk(n, fn, `${path}[${i}]`, parentType, parentKey));
  if (!node || typeof node !== 'object') return;
  fn(node, path, parentType, parentKey);
  for (const [k, v] of Object.entries(node)) if (typeof v === 'object') walk(v, fn, `${path}.${k}`, node['@type'] || parentType, k);
}

/** Validate one JSON-LD object. ctx: { site, visibleText, allowedTypes, now } */
export function validateSchema(obj, { site, visibleText = null, allowedTypes = null, now = new Date() } = {}) {
  const out = []; if (!obj) return out;
  if (obj['@context'] !== 'https://schema.org') out.push(issue('error', 'schema-context', 'Missing or wrong @context'));
  const vis = visibleText != null ? ` ${norm(visibleText)} ` : null;
  walk(obj, (node, path, parentType, parentKey) => {
    const t = node['@type'];
    if (t && NOT_USED_TYPES[t] && !(t === 'Person' && parentType === 'Article' && parentKey === 'author')) out.push(issue('error', 'schema-unsupported-type', `${t} at ${path}: ${NOT_USED_TYPES[t]}`));
    if (t && allowedTypes && path === '$' && !allowedTypes.includes(t)) out.push(issue('error', 'schema-type-not-allowed', `${t} is not allowed for this template (allowed: ${allowedTypes.join(', ')})`));
    for (const p of FORBIDDEN_PROPS) if (p in node) out.push(issue('error', 'schema-forbidden-property', `Unsupported property "${p}" at ${path}`));
    if (path === '$') for (const p of REQUIRED[t] || []) if (node[p] == null || node[p] === '') out.push(issue('error', 'schema-missing-required', `${t} is missing "${p}" at ${path}`));
    for (const [k, v] of Object.entries(node)) {
      if (v === undefined || v === null) out.push(issue('error', 'schema-empty-value', `Empty value for "${k}" at ${path}`));
      if (['url', 'item', 'mainEntityOfPage', 'logo'].includes(k) && typeof v === 'string') {
        try { const u = new URL(v); if (site && ['url', 'item', 'mainEntityOfPage'].includes(k) && t !== 'Organization' && parentType !== 'JobPosting' && u.host !== new URL(site.origin).host && !(t === 'Person')) out.push(issue('error', 'schema-foreign-url', `${k} points off-site at ${path}: ${v}`)); } catch { out.push(issue('error', 'schema-bad-url', `${k} is not an absolute URL at ${path}: ${v}`)); }
      }
      if (/^date|validThrough$/.test(k) && typeof v === 'string' && isNaN(Date.parse(v))) out.push(issue('error', 'schema-bad-date', `${k} is not a valid date at ${path}`));
    }
    if (vis) for (const p of VISIBLE_PROPS[t] || []) if (typeof node[p] === 'string' && !vis.includes(` ${norm(node[p])} `)) out.push(issue('error', 'schema-not-visible', `${t}.${p} "${node[p]}" does not appear on the visible page`));
    if (t === 'JobPosting') {
      if (node.validThrough && new Date(node.validThrough) < now) out.push(issue('error', 'schema-job-expired', `JobPosting validThrough ${node.validThrough} is in the past`));
      if (node.validThrough && node.datePosted && new Date(node.validThrough) < new Date(node.datePosted)) out.push(issue('error', 'schema-job-dates', 'validThrough is before datePosted'));
      if (node.title && PLACEHOLDER_TITLE.some(r => r.test(node.title))) out.push(issue('error', 'schema-job-placeholder', `Placeholder job title "${node.title}"`));
      if (!node.jobLocation && node.jobLocationType !== 'TELECOMMUTE') out.push(issue('error', 'schema-job-location', 'JobPosting needs jobLocation or jobLocationType TELECOMMUTE'));
      if (node.jobLocationType === 'TELECOMMUTE' && !node.applicantLocationRequirements) out.push(issue('error', 'schema-job-remote-country', 'Remote JobPosting needs applicantLocationRequirements'));
    }
  });
  return out;
}
