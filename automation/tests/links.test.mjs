import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planLinks, findOrphans, validatePageLinks } from '../reusable-modules/links.mjs';
import { freshCtx, decide, codes } from './helpers.mjs';

const v = (ctx, id, links, released = []) => validatePageLinks(id, links, { pages: ctx.pages, site: ctx.site, rules: ctx.rules, releasedIds: new Set(released) });

test('link plan never points at unreleased or conditional pages', () => {
  const ctx = freshCtx();
  const plan = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: ctx.decisions });
  assert.deepEqual(plan.P01.contextual, []);
  assert.deepEqual(plan.P01.deferred, ['P04', 'P05', 'P06', 'P02', 'P03']);
  assert.ok(!plan.P01.nav.includes('P13'), 'Jobs in main nav waits on D5');
  assert.ok(plan.P01.footer.includes('P13'));
  const released = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: ctx.decisions, releasedIds: new Set(['P04', 'P05']) });
  assert.deepEqual(released.P04.contextual, ['P01', 'P05']);
  assert.deepEqual(released.P04.missingRequired, ['P06']);
  assert.ok(released.P01.nav.includes('P04'));
  const d5 = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: decide(freshCtx(), 'D5').decisions });
  assert.ok(d5.P01.nav.includes('P13'));
});

test('broken links, links to legacy URLs and to unreleased pages are errors', () => {
  const ctx = freshCtx();
  const c = codes(v(ctx, 'P04', [
    { href: '/does-not-exist', placement: 'contextual' },
    { href: '/maintenance-plans', placement: 'contextual' },
    { href: '/?for=technicians', placement: 'contextual' },
    { href: '/owner', placement: 'contextual' },
    { href: '/jobs?sort=recent', placement: 'footer' },
  ], ['P04']));
  for (const code of ['link-broken', 'link-to-redirect', 'link-to-app-route', 'link-non-canonical']) assert.ok(c.includes(code), code);
});

test('employer and technician journeys stay distinct', () => {
  const ctx = freshCtx();
  const pIds = ['P04', 'P08', 'P03'];
  for (const id of pIds) ctx.pages.find(p => p.id === id).status = 'approved';
  assert.ok(codes(v(ctx, 'P03', [{ href: '/guides/repair-shop-scheduling', placement: 'contextual' }], pIds)).includes('link-journey-mix'));
  assert.ok(codes(v(ctx, 'P04', [{ href: '/jobs', placement: 'contextual' }], pIds)).includes('link-journey-mix'));
  assert.ok(!codes(v(ctx, 'P04', [{ href: '/jobs', placement: 'footer' }], pIds)).includes('link-journey-mix'), 'footer links are global');
});

test('a guide links to exactly one product page and required links must be present', () => {
  const ctx = freshCtx();
  const rel = ['P04', 'P05', 'P08'];
  const c = codes(v(ctx, 'P08', [{ href: '/product/scheduler', placement: 'contextual' }, { href: '/product/dispatch-assistant', placement: 'contextual' }], rel));
  assert.ok(c.includes('link-guide-products'));
  assert.ok(codes(v(ctx, 'P08', [], rel)).includes('link-required-missing'));
  assert.deepEqual(v(ctx, 'P08', [{ href: '/product/scheduler', placement: 'contextual' }], rel), []);
});

test('orphan detection', () => {
  const ctx = freshCtx();
  const rel = new Set(['P04']);
  const noLinks = { P01: { contextual: [], nav: [], footer: [] }, P04: { contextual: [], nav: [], footer: [] } };
  assert.ok(findOrphans(noLinks, { pages: ctx.pages, releasedIds: rel }).includes('P04'));
  const plan = planLinks({ pages: ctx.pages, rules: ctx.rules, decisions: ctx.decisions, releasedIds: rel });
  assert.ok(!findOrphans(plan, { pages: ctx.pages, releasedIds: rel }).includes('P04'));
  // P17/P18 reachable via footer
  assert.deepEqual(findOrphans(plan, { pages: ctx.pages, releasedIds: rel }), []);
});
