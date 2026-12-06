import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canonicalUrl, validateCanonical, robotsDirective, sitemapEntries, validateSitemap, buildRobotsTxt, validateRobotsTxt, resolveRoute, jobResponse, sitemapXml, parseSitemapLocs } from '../reusable-modules/indexing.mjs';
import { freshCtx, decide, page, codes } from './helpers.mjs';

test('canonical: strips tracking and sort params, keeps page>1 on /jobs, removes trailing slash and fragments', () => {
  const { site } = freshCtx();
  assert.equal(canonicalUrl('/jobs?page=1&sort=recent&order=desc', site), 'https://kettlewick.example/jobs');
  assert.equal(canonicalUrl('/jobs?sort=recent&page=3', site), 'https://kettlewick.example/jobs?page=3');
  assert.equal(canonicalUrl('/about/?utm_source=x#team', site), 'https://kettlewick.example/about');
  assert.equal(canonicalUrl('http://www.example.com/about', site), 'https://kettlewick.example/about');
  assert.equal(canonicalUrl('/', site), 'https://kettlewick.example/');
});

test('canonical validation catches wrong host, relative URL, params and mismatch', () => {
  const { site } = freshCtx();
  assert.deepEqual(validateCanonical('/about', 'https://kettlewick.example/about', site), []);
  assert.ok(codes(validateCanonical('/about', '/about', site)).includes('canonical-not-absolute'));
  assert.ok(codes(validateCanonical('/about', 'https://other-site.example/about', site)).includes('canonical-host'));
  assert.ok(codes(validateCanonical('/jobs', 'https://kettlewick.example/jobs?sort=recent', site)).includes('canonical-mismatch'));
  assert.ok(codes(validateCanonical('/about', 'https://kettlewick.example/', site)).includes('canonical-mismatch'));
  assert.ok(codes(validateCanonical('/about', null, site)).includes('canonical-missing'));
});

test('robots directives follow status: conditional, blocked privacy and draft pages are never indexed; app routes untouched', () => {
  const ctx = freshCtx();
  assert.equal(robotsDirective(page(ctx, 'P01')).directive, 'index, follow');
  assert.equal(robotsDirective(page(ctx, 'P10'), { released: true }).directive, 'noindex');
  assert.equal(robotsDirective(page(ctx, 'P07'), { released: true }).directive, 'noindex');
  assert.equal(robotsDirective(page(ctx, 'P15')).directive, 'noindex');
  assert.equal(robotsDirective(page(ctx, 'P16')).directive, 'noindex');
  assert.equal(robotsDirective(page(ctx, 'P04'), { mode: 'draft' }).directive, 'noindex, nofollow');
  assert.equal(robotsDirective(page(ctx, 'P04')).directive, 'noindex', 'unreleased new page');
  assert.equal(robotsDirective(page(ctx, 'P04'), { released: true }).directive, 'index, follow');
  for (const id of ['R01', 'R02', 'R03', 'R06', 'R07']) assert.equal(robotsDirective(page(ctx, id)).action, 'leave-unchanged', id);
});

test('sitemap contains only live/released, approved, indexable canonical pages', () => {
  const ctx = freshCtx();
  const ids = sitemapEntries(ctx.pages, ctx.site).map(e => e.id);
  assert.deepEqual(ids, ['P01', 'P13', 'P17', 'P18']);
  assert.ok(!ids.includes('P15'), 'companies directory is privacy-restricted');
  const withRelease = sitemapEntries(ctx.pages, ctx.site, { releasedIds: new Set(['P04', 'P10']) }).map(e => e.id);
  assert.ok(withRelease.includes('P04'));
  assert.ok(!withRelease.includes('P10'), 'conditional page must not enter the sitemap even if marked released');
  const xml = sitemapXml(sitemapEntries(ctx.pages, ctx.site));
  assert.equal(parseSitemapLocs(xml).length, 4);
});

test('sitemap validation flags wrong entries', () => {
  const ctx = freshCtx();
  const bad = [
    { loc: 'https://kettlewick.example/companies' },                 // privacy noindex
    { loc: 'https://kettlewick.example/jobs?sort=recent' },          // parameter
    { loc: 'https://other-site.example/someone' },                           // other host
    { loc: 'https://kettlewick.example/maintenance-plans' },          // conditional
    { loc: 'https://kettlewick.example/' }, { loc: 'https://kettlewick.example/' }, // duplicate
    { loc: 'https://kettlewick.example/terms', lastmod: '2099-01-01' }, // future
    { loc: 'https://kettlewick.example/owner' },                 // disallowed + not a page
  ];
  const c = codes(validateSitemap(bad, ctx.pages, ctx.site, { today: '2026-12-05', disallow: ['/owner'] }));
  for (const code of ['sitemap-noindex-page', 'sitemap-not-canonical', 'sitemap-host', 'sitemap-duplicate', 'sitemap-lastmod', 'sitemap-disallowed', 'sitemap-unknown-page']) assert.ok(c.includes(code), code);
  assert.deepEqual(validateSitemap(sitemapEntries(ctx.pages, ctx.site), ctx.pages, ctx.site), []);
});

test('robots.txt keeps blocked routes unchanged and never blocks an indexable page', () => {
  const ctx = freshCtx();
  const txt = buildRobotsTxt(ctx.site, ctx.pages);
  for (const d of ['/technician', '/owner', '/api', '/book', '/job-reports']) assert.match(txt, new RegExp(`Disallow: ${d}\\n`));
  assert.match(txt, /Sitemap: https:\/\/kettlewick.example\/sitemap.xml/);
  assert.equal(validateRobotsTxt(txt, ctx.pages, ctx.site).filter(i => i.severity === 'error').length, 0);
  const wrong = txt.replace('Disallow: /api', 'Disallow: /api\nDisallow: /jobs');
  assert.ok(codes(validateRobotsTxt(wrong, ctx.pages, ctx.site)).includes('robots-blocks-indexable'));
  assert.ok(codes(validateRobotsTxt('User-agent: *\nDisallow: /api\n', ctx.pages, ctx.site)).includes('robots-no-sitemap'));
  // /technician prefix must not block /for-technicians or /product/job-reports
  const released = new Set(['P06']);
  assert.equal(validateRobotsTxt(txt, ctx.pages, ctx.site, { releasedIds: released }).filter(i => i.severity === 'error').length, 0);
});

test('route resolver: blocked app routes untouched, D8 gates technician redirects, 404/410 only when catch-all replaced', () => {
  const ctx = freshCtx();
  const r = (u, o = {}) => resolveRoute(u, { pages: ctx.pages, site: ctx.site, ...o });
  assert.equal(r('/owner').status, 'unchanged');
  assert.equal(r('/job-reports').status, 'unchanged');
  assert.equal(r('/technician').status, 'unchanged');
  assert.equal(r('/?for=technicians').status, 'unchanged');
  assert.equal(r('/nothing-here').status, 'unchanged');
  assert.equal(r('/nothing-here', { catchAllReplaced: true }).status, 404);
  assert.equal(r('/old-guide', { catchAllReplaced: true, retired: new Set(['/old-guide']) }).status, 410);
  assert.equal(r('/jobs?sort=recent').status, 200);
  // Once D8 is decided and engineering marks R04/R05 approved, the redirect activates.
  const ctx2 = decide(freshCtx(), 'D8'); for (const id of ['R04', 'R05']) page(ctx2, id).status = 'approved';
  const res = resolveRoute('/?for=technicians', { pages: ctx2.pages, site: ctx2.site });
  assert.equal(res.status, 301); assert.equal(res.location, 'https://kettlewick.example/for-technicians');
  assert.equal(resolveRoute('/?role=technician&x=1', { pages: ctx2.pages, site: ctx2.site }).status, 301);
});

test('job lifecycle responses', () => {
  const now = new Date('2026-12-05');
  assert.equal(jobResponse({ status: 'open', validThrough: '2027-01-01' }, { now }).status, 200);
  assert.equal(jobResponse({ status: 'closed', closedOn: '2026-12-01' }, { now }).robots, 'noindex');
  assert.equal(jobResponse({ status: 'closed', closedOn: '2026-09-01' }, { now }).status, 410);
  assert.equal(jobResponse({ status: 'closed', closedOn: '2026-09-01', replacementUrl: '/jobs/x' }, { now }).status, 301);
});
