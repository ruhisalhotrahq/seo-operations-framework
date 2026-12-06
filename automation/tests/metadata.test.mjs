import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMetadata, validateMetadataSet, toNextMetadata } from '../reusable-modules/metadata.mjs';
import { freshCtx, approvedCtx, page, codes } from './helpers.mjs';
import { P04, P05, P02 } from './fixtures/content.mjs';

const meta = (ctx, id, content, released = true) => buildMetadata({ page: page(ctx, id), content, site: ctx.site, decisions: ctx.decisions, released });

test('brand suffix is withheld while D7 is open and reported as a release blocker', () => {
  const ctx = freshCtx();
  const m = meta(ctx, 'P04', P04);
  assert.equal(m.title, P04.fields.meta_title.value);
  assert.equal(m.openGraph.siteName, null);
  assert.ok(codes(validateMetadataSet([m], { ...ctx, releasedIds: new Set(['P04']) })).includes('meta-decision-pending'));
});

test('brand suffix, canonical, og:url and robots are assembled when decisions are recorded', () => {
  const ctx = approvedCtx();
  const m = meta(ctx, 'P04', P04);
  assert.equal(m.title, `${P04.fields.meta_title.value} | Fixture Brand`);
  assert.equal(m.canonical, 'https://kettlewick.example/product/scheduler');
  assert.equal(m.openGraph.url, m.canonical);
  assert.equal(m.robots, 'index, follow');
  const issues = validateMetadataSet([m], { ...ctx, releasedIds: new Set(['P04']) });
  assert.equal(issues.filter(i => i.severity === 'error' || i.severity === 'blocker').length, 0, JSON.stringify(issues));
  const next = toNextMetadata(m);
  assert.deepEqual(next.robots, { index: true, follow: true });
  assert.equal(next.alternates.canonical, m.canonical);
});

test('duplicate titles and descriptions are errors', () => {
  const ctx = approvedCtx();
  const a = meta(ctx, 'P04', P04);
  const b = meta(ctx, 'P05', { ...P05, fields: { ...P05.fields, meta_title: P04.fields.meta_title, meta_description: P04.fields.meta_description } });
  const c = codes(validateMetadataSet([a, b], { ...ctx, releasedIds: new Set(['P04', 'P05']) }));
  assert.ok(c.includes('meta-duplicate-title')); assert.ok(c.includes('meta-duplicate-description'));
});

test('missing values and placeholders are errors', () => {
  const ctx = approvedCtx();
  const m = meta(ctx, 'P04', { ...P04, fields: { ...P04.fields, meta_description: { value: null }, h1: { value: 'TBD heading' } } });
  const c = codes(validateMetadataSet([m], { ...ctx, releasedIds: new Set(['P04']) }));
  assert.ok(c.includes('meta-missing-description')); assert.ok(c.includes('meta-placeholder'));
});

test('incorrect canonical, conflicting og:url and wrong robots are caught', () => {
  const ctx = approvedCtx();
  const m = meta(ctx, 'P04', P04);
  const broken = { ...m, canonical: 'https://kettlewick.example/product/scheduler?utm=1', openGraph: { ...m.openGraph, url: 'https://kettlewick.example/' }, robots: 'index, follow' };
  const c = codes(validateMetadataSet([broken], { ...ctx, releasedIds: new Set() }));
  assert.ok(c.includes('canonical-mismatch')); assert.ok(c.includes('meta-og-url-conflict')); assert.ok(c.includes('meta-robots-conflict'));
});

test('conditional keyword (dispatch assistant as "AI dispatch software", D4 open) cannot be targeted', () => {
  const ctx = approvedCtx();
  const m = meta(ctx, 'P05', { ...P05, fields: { ...P05.fields, meta_title: { ...P05.fields.meta_title, value: 'Dispatch assistant: the AI dispatch software for repair shops' } } });
  assert.ok(codes(validateMetadataSet([m], { ...ctx, releasedIds: new Set(['P05']) })).includes('meta-conditional-keyword'));
});

test('excluded technician-side search phrases are never targeted', () => {
  const ctx = approvedCtx();
  const m = meta(ctx, 'P02', { ...P02, fields: { ...P02.fields, meta_description: { ...P02.fields.meta_description, value: 'Learn how to fix a dishwasher or find appliance repair near me today.' } } });
  const issues = validateMetadataSet([m], { ...ctx, releasedIds: new Set(['P02']) });
  assert.ok(issues.filter(i => i.code === 'meta-excluded-keyword').length >= 2);
});

test('character ranges are guidance: outside them is a warning, never an error', () => {
  const ctx = approvedCtx();
  const m = meta(ctx, 'P04', { ...P04, fields: { ...P04.fields, meta_title: { ...P04.fields.meta_title, value: 'Repair shop scheduling software for small teams that want fewer missed visits every week' } } });
  const issues = validateMetadataSet([m], { ...ctx, releasedIds: new Set(['P04']) });
  const len = issues.find(i => i.code === 'meta-title-length');
  assert.equal(len.severity, 'warning');
});
