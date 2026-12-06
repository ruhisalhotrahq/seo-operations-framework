import { loadSite } from '../reusable-modules/config.mjs';
export const CONFIG_DIR = new URL('../../examples/synthetic-company/automation-config/', import.meta.url).pathname;
export const freshCtx = () => structuredClone(loadSite(CONFIG_DIR));
export const decide = (ctx, ...ids) => { for (const id of ids) ctx.decisions[id] = { ...ctx.decisions[id], status: 'decided', answer: 'test answer', decided_by: 'test', decided_on: '2026-12-01' }; return ctx; };
/** A context in which the decisions a release needs are recorded and brand facts approved: for happy-path tests only. */
export function approvedCtx() {
  const ctx = decide(freshCtx(), 'D0', 'D1', 'D7');
  ctx.site.brand.titleSuffix.value = 'Fixture Brand';
  ctx.site.brand.ogSiteName.value = 'Fixture Brand';
  ctx.site.brand.legalName.approved_by = 'Fixture Approver';
  return ctx;
}
export const unfixture = (c) => ({ ...structuredClone(c), fixture: false });
export const page = (ctx, id) => ctx.pages.find(p => p.id === id);
export const codes = (issues) => issues.map(i => i.code);
