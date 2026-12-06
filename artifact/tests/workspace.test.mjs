import assert from 'node:assert/strict'; import { test } from 'node:test'; import { readFileSync } from 'node:fs';
import { validateConfig, buildWorkspace, findSecrets } from '../tools/new-workspace.mjs';
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8'));
const blank = read('../../templates/company-configuration.json');
const example = read('../../examples/synthetic-company/company-configuration.json');

test('the blank template is refused until every placeholder is filled', () => {
  assert.match(validateConfig(blank).join(' '), /Unfilled placeholders/);
});
test('the synthetic configuration is accepted', () => { assert.deepEqual(validateConfig(example), []); });
test('credentials and tracking IDs are refused', () => {
  for (const bad of ['G-ABC123XYZ9', 'GTM-ABCD12', 'ghp_' + 'a'.repeat(30), 'AIza' + 'b'.repeat(30)]) {
    const c = structuredClone(example); c.tools.other = [bad];
    assert.ok(validateConfig(c).some((e) => /credentials and tracking IDs/.test(e)), bad);
  }
  assert.deepEqual(findSecrets('"password": ""'), [], 'an empty field is not a secret');
});
test('a new workspace starts with the 19-step checklist, starter tasks and nothing invented', () => {
  const ws = buildWorkspace(example, {}, '2026-12-01');
  assert.equal(ws.meta.checklist.length, 19);
  assert.deepEqual(ws.meta.domains, example.websites.domains);
  assert.ok(ws.tasks.length >= 10);
  assert.equal(ws.pages.length, 0); assert.equal(ws.perf.length, 0); assert.equal(ws.urls.length, 0);
  assert.ok(ws.access.every((a) => a.access === 'Not requested' && a.connection === 'Not connected'));
});
test('duplicate record ids are refused', () => {
  assert.throws(() => buildWorkspace(example, { tasks: [{ id: 'T-001' }] }), /Duplicate id/);
});
