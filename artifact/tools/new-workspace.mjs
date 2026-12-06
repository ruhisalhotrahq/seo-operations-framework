// Builds the Control Centre's starting data (workspace.json) from a filled-in company-configuration.json.
// Optional: a records folder with pages.json, questions.json, urls.json, batches.json, perf.json, updates.json,
// tasks.json (added to the starter tasks), history.json. Company records belong in a private folder.
//
// Usage: node artifact/tools/new-workspace.mjs <company-configuration.json> [--records <folder>] [--out <workspace.json>]
// Status: Locally tested (with the synthetic example only).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { STARTER_TASKS, ROUTINES, DEFAULT_ROLES, accessRows, checklist } from './defaults.mjs';

const COLLECTIONS = ['tasks', 'pages', 'questions', 'urls', 'batches', 'kwdecisions', 'updates', 'access', 'routines', 'perf', 'history'];
const SECRET_PATTERNS = [
  [/AIza[0-9A-Za-z_-]{20,}/, 'Google API key'], [/\bG-[A-Z0-9]{6,}\b/, 'GA4 measurement ID'], [/\bGTM-[A-Z0-9]{4,}\b/, 'Tag Manager container ID'],
  [/\bUA-\d{4,}-\d+\b/, 'Universal Analytics ID'], [/ghp_[0-9A-Za-z]{20,}|github_pat_[0-9A-Za-z_]{20,}/, 'GitHub token'], [/sk-[A-Za-z0-9_-]{20,}/, 'API secret key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'private key'], [/"(password|passwd|secret|token|api_?key|client_secret)"\s*:\s*"[^"]+"/i, 'credential field'],
];

export function findSecrets(text) {
  return SECRET_PATTERNS.filter(([re]) => re.test(text)).map(([, label]) => label);
}

export function validateConfig(cfg) {
  const errors = [];
  const text = JSON.stringify(cfg);
  const left = [...new Set(text.match(/\{\{[A-Z0-9_-]+\}\}/g) || [])];
  if (left.length) errors.push(`Unfilled placeholders: ${left.join(', ')} (fill them in or delete the item).`);
  for (const s of findSecrets(text)) errors.push(`Looks like a ${s}. Remove it: credentials and tracking IDs never go in the configuration.`);
  if (!cfg.company?.name) errors.push('company.name is required.');
  if (!(cfg.websites?.domains || []).length) errors.push('websites.domains needs at least one domain.');
  if (!(cfg.company?.audiences || []).length) errors.push('company.audiences needs at least one audience.');
  return errors;
}

export function buildWorkspace(cfg, records = {}, today = new Date().toISOString().slice(0, 10)) {
  const domains = cfg.websites.domains;
  const roles = cfg.team?.roles?.length ? cfg.team.roles : DEFAULT_ROLES;
  const ws = {
    meta: {
      source: 'company-configuration.json (built with artifact/tools/new-workspace.mjs)', snapshotDate: today,
      refreshed: { searchConsole: '', ga4: '', conversions: '', keywords: '', googleUpdates: '', indexation: '' },
      brand: { company: cfg.company.name, legalName: cfg.company.legalName || '', products: (cfg.company.products || []).map((p) => p.name), domains, brandSource: cfg.brandIntelligence?.source || '' },
      domains, audiences: cfg.company.audiences, roles, me: cfg.workspace?.defaultRole || roles[0],
      top: cfg.workspace?.topTaskIds || [], checklist: checklist(),
    },
    tasks: [...STARTER_TASKS.map((t) => ({ ...t, added: today, updated: today })), ...(records.tasks || [])],
    routines: records.routines || ROUTINES,
    access: records.access || accessRows(domains),
  };
  for (const c of COLLECTIONS) if (!ws[c]) ws[c] = records[c] || [];
  const ids = new Set();
  for (const c of COLLECTIONS) for (const r of ws[c]) { const k = `${c}/${r.id}`; if (!r.id) throw new Error(`A record in ${c} has no id`); if (ids.has(k)) throw new Error(`Duplicate id ${k}`); ids.add(k); }
  return ws;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const cfgPath = args[0];
  if (!cfgPath) { console.error('Usage: node artifact/tools/new-workspace.mjs <company-configuration.json> [--records <folder>] [--out <workspace.json>]'); process.exit(2); }
  const opt = (name) => { const i = args.indexOf(name); return i > -1 ? args[i + 1] : null; };
  const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'));
  const errors = validateConfig(cfg);
  if (errors.length) { console.error('Configuration not ready:\n- ' + errors.join('\n- ')); process.exit(1); }
  const records = {};
  const dir = opt('--records');
  if (dir) for (const c of COLLECTIONS) { const f = join(resolve(dir), `${c}.json`); if (existsSync(f)) records[c] = JSON.parse(readFileSync(f, 'utf8')); }
  const ws = buildWorkspace(cfg, records, opt('--date') || undefined);
  const secrets = findSecrets(JSON.stringify(ws));
  if (secrets.length) { console.error(`Refusing to write: records contain what looks like a ${secrets.join(', ')}.`); process.exit(1); }
  const out = opt('--out') || 'workspace.json';
  writeFileSync(out, JSON.stringify(ws, null, 1));
  console.log(`${out} written: ${COLLECTIONS.map((c) => `${c} ${ws[c].length}`).join(', ')}`);
}
