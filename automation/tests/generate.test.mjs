import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generatePage, fieldSpecFor, findDuplicatePages } from '../reusable-modules/generate.mjs';
import { freshCtx, approvedCtx, decide, page, codes, unfixture } from './helpers.mjs';
import { P02, P04, P05, P08 } from './fixtures/content.mjs';

const gen = (ctx, id, content, mode = 'draft') => generatePage(page(ctx, id), content, ctx, mode);

test('conditional, blocked, excluded and existing-system pages are never generated', () => {
  const ctx = freshCtx();
  for (const id of ['P03', 'P07', 'P09', 'P10', 'P11', 'P12']) assert.ok(codes(gen(ctx, id, P04).issues).includes('gen-status'), id);
  for (const id of ['P15', 'P16', 'P14']) assert.ok(codes(gen(ctx, id, P04).issues).includes('gen-status'), id);
  assert.ok(codes(gen(ctx, 'R01', P04).issues).includes('gen-not-a-page'));
  assert.ok(codes(gen(ctx, 'P13', P04).issues).includes('gen-scope'));
});

test('field spec distinguishes mandatory, optional and approval-required fields per variant', () => {
  const ctx = freshCtx();
  const spec = fieldSpecFor(page(ctx, 'P05'), ctx.templates);
  const f = (n) => spec.find(x => x.name === n);
  assert.equal(f('recording_and_ai_disclosure').required, true);
  assert.equal(f('recording_and_ai_disclosure').highRisk, true);
  assert.equal(f('og_image').required, false);
  assert.ok(f('related_products'), 'product base variant applied');
  assert.equal(fieldSpecFor(page(ctx, 'P04'), ctx.templates).find(x => x.name === 'buying_motions').required, true);
});

test('draft generation works for an approved page with complete approved (fixture) content', () => {
  const ctx = freshCtx();
  const r = gen(ctx, 'P04', P04);
  assert.equal(r.ok, true, JSON.stringify(r.issues));
  assert.equal(r.model.metadata.robots, 'noindex, nofollow');
  assert.equal(r.model.url, '/product/scheduler');
  assert.ok(r.model.sections.length >= 6);
  assert.ok(r.model.schema.some(s => s['@type'] === 'WebPage'));
});

test('missing required fields stop generation', () => {
  const ctx = freshCtx();
  const c = structuredClone(P04); delete c.fields.limitations; delete c.fields.data_and_consent_summary;
  const r = gen(ctx, 'P04', c);
  assert.equal(r.ok, false);
  assert.equal(r.issues.filter(i => i.code === 'field-missing').length, 2);
  assert.ok(codes(gen(ctx, 'P04', null).issues).includes('content-missing'));
});

test('unapproved, wrong-approver, placeholder and decision-pending fields stop generation', () => {
  const ctx = freshCtx();
  const c = structuredClone(P05);
  c.fields.recording_and_ai_disclosure.approved_by = null;
  c.fields.limitations.approver_role = 'marketing';
  c.fields.who_its_for.value = 'TBD';
  const r = gen(ctx, 'P05', c);
  for (const code of ['field-unapproved', 'field-wrong-approver', 'field-placeholder']) assert.ok(codes(r.issues).includes(code), code);
  const g = gen(ctx, 'P08', P08); // market_emphasis waits on D1
  assert.equal(g.ok, false);
  assert.ok(g.issues.some(i => i.code === 'field-decision-pending' && i.severity === 'blocker'));
  assert.equal(gen(decide(freshCtx(), 'D1'), 'P08', P08).ok, true);
});

test('privacy: forbidden sources, personal emails, phone numbers and real-data samples are refused', () => {
  const ctx = freshCtx();
  const c = structuredClone(P02);
  c.fields.company_description.source = 'profiles.kettlewick.example export';
  c.fields.contact_details.value = 'someone.person@example.net, +91 98765 43210';
  c.fields.verification_process.value = 'See https://www.linkedin.com/in/someone';
  const r = gen(ctx, 'P02', c);
  for (const code of ['field-forbidden-source', 'privacy-email', 'privacy-phone', 'privacy-profile-url']) assert.ok(codes(r.issues).includes(code), code);
  const s = structuredClone(P04); delete s.fields.sample_output_image.sample_data;
  assert.ok(codes(gen(ctx, 'P04', s).issues).includes('field-real-data-sample'));
  assert.equal(gen(ctx, 'P02', P02).ok, true, 'site-domain contact addresses are allowed');
});

test('release mode needs D0 and never accepts fixture content', () => {
  const r = gen(freshCtx(), 'P04', P04, 'release');
  assert.ok(codes(r.issues).includes('gen-architecture-signoff'));
  assert.ok(codes(r.issues).includes('gen-fixture-content'));
  const ok = gen(approvedCtx(), 'P04', unfixture(P04), 'release');
  assert.equal(ok.ok, true, JSON.stringify(ok.issues));
  assert.equal(ok.model.mode, 'release');
});

test('duplicate and near-duplicate generated pages are detected', () => {
  const ctx = freshCtx();
  const a = gen(ctx, 'P04', P04).model;
  const b = { ...structuredClone(a), pageId: 'P05', url: '/product/dispatch-assistant' };
  const c = codes(findDuplicatePages([a, b]));
  assert.ok(c.includes('dup-h1')); assert.ok(c.includes('dup-body'));
  const y = gen(ctx, 'P05', P05).model;
  assert.deepEqual(findDuplicatePages([a, y]), []);
});
