import { test } from 'node:test';
import assert from 'node:assert/strict';
import { organization, website, validateSchema, evaluateJob, jobPosting, article } from '../reusable-modules/schema.mjs';
import { freshCtx, approvedCtx, page, codes } from './helpers.mjs';
import { jobs, P08 } from './fixtures/content.mjs';

const now = new Date('2026-12-05');

test('Organization is withheld until the legal name is approved; unapproved facts are never emitted', () => {
  assert.equal(organization(freshCtx().site, freshCtx().decisions).data, null);
  const ctx = approvedCtx();
  const o = organization(ctx.site, ctx.decisions);
  assert.equal(o.data['@type'], 'Organization');
  assert.ok(!('logo' in o.data) && !('sameAs' in o.data), 'logo/sameAs not approved');
  assert.ok(o.withheld.includes('logo'));
  assert.deepEqual(validateSchema(o.data, { site: ctx.site }), []);
  assert.deepEqual(validateSchema(website(ctx.site).data, { site: ctx.site }), []);
});

test('fake ratings, reviews, prices and availability are rejected', () => {
  const { site } = freshCtx();
  const fake = { '@context': 'https://schema.org', '@type': 'Service', name: 'X', provider: { '@id': 'x' }, aggregateRating: { ratingValue: 5 }, offers: { price: 10, availability: 'InStock' }, review: [] };
  const c = codes(validateSchema(fake, { site }));
  assert.ok(c.filter(x => x === 'schema-forbidden-property').length >= 3);
});

test('unsupported types are rejected (FAQPage, Product, ProfilePage, stray Person)', () => {
  const { site } = freshCtx();
  for (const t of ['FAQPage', 'Product', 'ProfilePage', 'SoftwareApplication']) assert.ok(codes(validateSchema({ '@context': 'https://schema.org', '@type': t, name: 'x' }, { site })).includes('schema-unsupported-type'), t);
  const personInPage = { '@context': 'https://schema.org', '@type': 'WebPage', name: 'x', url: 'https://kettlewick.example/x', mentions: { '@type': 'Person', name: 'Somebody' } };
  assert.ok(codes(validateSchema(personInPage, { site })).includes('schema-unsupported-type'));
  assert.ok(codes(validateSchema({ '@context': 'https://schema.org', '@type': 'Article', headline: 'h' }, { site, allowedTypes: ['WebPage'] })).includes('schema-type-not-allowed'));
});

test('schema values must be visible on the page', () => {
  const { site } = freshCtx();
  const s = { '@context': 'https://schema.org', '@type': 'WebPage', name: 'A headline that is not on the page', url: 'https://kettlewick.example/about' };
  assert.ok(codes(validateSchema(s, { site, visibleText: 'About the company. Something else.' })).includes('schema-not-visible'));
  assert.deepEqual(validateSchema({ ...s, name: 'About the company' }, { site, visibleText: 'About the company. Something else.' }), []);
});

test('Article: author is the only Person allowed; required fields enforced', () => {
  const ctx = approvedCtx();
  const a = article(page(ctx, 'P08'), P08.fields, ctx.site, { h1: P08.fields.h1.value, description: 'd' });
  assert.deepEqual(validateSchema(a, { site: ctx.site }), []);
  const missing = { ...a }; delete missing.datePublished;
  assert.ok(codes(validateSchema(missing, { site: ctx.site })).includes('schema-missing-required'));
});

test('JobPosting only for qualifying live jobs (gate G-JOB)', () => {
  const { site } = freshCtx();
  assert.equal(evaluateJob(jobs.good, { now }).qualifies, true);
  const good = jobPosting(jobs.good, site, { now }).data;
  assert.deepEqual(validateSchema(good, { site, now }), []);
  assert.ok(!('baseSalary' in good), 'salary only when employer provides it');
  for (const [k, reason] of [['placeholder', 'placeholder'], ['derivedDate', 'derived'], ['expired', 'passed'], ['unapprovedEmployer', 'approved public listing']]) {
    const r = jobPosting(jobs[k], site, { now });
    assert.equal(r.data, null, k); assert.ok(r.reasons.some(x => x.includes(reason)), `${k}: ${r.reasons}`);
  }
  const expired = { ...good, validThrough: '2026-10-01' };
  assert.ok(codes(validateSchema(expired, { site, now })).includes('schema-job-expired'));
  const remoteNoCountry = { ...good, jobLocation: undefined, jobLocationType: 'TELECOMMUTE' }; delete remoteNoCountry.jobLocation;
  assert.ok(codes(validateSchema(remoteNoCountry, { site, now })).includes('schema-job-remote-country'));
});
