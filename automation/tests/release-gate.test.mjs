import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generatePage } from '../reusable-modules/generate.mjs';
import { validateRelease } from '../reusable-modules/release-gate.mjs';
import { freshCtx, approvedCtx, page, codes, unfixture } from './helpers.mjs';
import { P02, P04, P05 } from './fixtures/content.mjs';

const release = (ctx, ids, contents) => ids.map((id, i) => generatePage(page(ctx, id), contents[i], ctx, 'release'));

test('happy path: approved pages with approved content pass the release gate (simulated decisions)', () => {
  const ctx = approvedCtx();
  const results = release(ctx, ['P02', 'P04', 'P05'], [P02, P04, P05].map(unfixture));
  assert.ok(results.every(r => r.ok), JSON.stringify(results.flatMap(r => r.issues)));
  const gate = validateRelease(results.map(r => r.model), ctx);
  assert.equal(gate.pass, true, JSON.stringify(gate.issues.filter(i => i.severity !== 'warning'), null, 1));
  assert.ok(gate.sitemap.some(e => e.id === 'P04'));
  assert.match(gate.robotsTxt, /Disallow: \/owner/);
});

test('the real configuration today: nothing can be released (D0 and D7 open)', () => {
  const ctx = freshCtx();
  const model = generatePage(page(ctx, 'P04'), P04, ctx, 'draft').model;
  const gate = validateRelease([model], ctx);
  assert.equal(gate.pass, false);
  const c = codes(gate.issues);
  for (const code of ['release-d0', 'release-draft-model', 'meta-decision-pending']) assert.ok(c.includes(code), code);
});

test('a conditional page slipped into a release is caught', () => {
  const ctx = approvedCtx();
  const good = release(ctx, ['P04'], [unfixture(P04)])[0].model;
  const sneaky = { ...structuredClone(good), pageId: 'P10', url: '/maintenance-plans', h1: 'Maintenance plans', metadata: { ...good.metadata, pageId: 'P10', url: '/maintenance-plans', canonical: 'https://kettlewick.example/maintenance-plans', openGraph: { ...good.metadata.openGraph, url: 'https://kettlewick.example/maintenance-plans' }, title: 'Maintenance plans', description: 'Different description for the reference check page.' } };
  const gate = validateRelease([good, sneaky], ctx);
  assert.ok(codes(gate.issues).includes('release-status'));
  assert.ok(codes(gate.issues).includes('meta-robots-conflict'));
  assert.equal(gate.pass, false);
});

test('privacy leak and broken link in a model are caught at the gate', () => {
  const ctx = approvedCtx();
  const m = release(ctx, ['P04'], [unfixture(P04)])[0].model;
  m.sections.push({ id: 'extra', value: 'Contact the technician at real.person@example.com' });
  m.links = [{ href: '/product/job-reports', placement: 'contextual' }, { href: '/product/dispatch-assistant', placement: 'contextual' }, { href: '/', placement: 'contextual' }];
  const c = codes(validateRelease([m], ctx).issues);
  assert.ok(c.includes('privacy-email')); assert.ok(c.includes('link-broken'));
});
