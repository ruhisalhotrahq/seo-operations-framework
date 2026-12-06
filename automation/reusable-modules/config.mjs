// Loads one site's configuration folder into the context object every module expects.
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULT_PRIVACY_RULES } from './privacy.mjs';

const json = (p) => JSON.parse(readFileSync(p, 'utf8'));

export function loadSite(dir) {
  const pagesFile = json(join(dir, 'pages.json'));
  const privacy = existsSync(join(dir, 'privacy.json')) ? json(join(dir, 'privacy.json')) : {};
  return {
    dir,
    site: json(join(dir, 'site.json')),
    decisions: json(join(dir, 'decisions.json')),
    templates: json(join(dir, 'templates.json')),
    rules: json(join(dir, 'links.json')),
    pages: pagesFile.pages,
    excludedKeywords: pagesFile.excludedKeywords,
    privacyRules: { ...DEFAULT_PRIVACY_RULES, ...privacy, forbiddenKeys: [...DEFAULT_PRIVACY_RULES.forbiddenKeys, ...(privacy.forbiddenKeys || [])] },
    today: new Date().toISOString().slice(0, 10),
  };
}

/** Approved content records live in <dir>/content/<PAGE_ID>.json. */
export function loadContent(dir, pageId) {
  const f = join(dir, 'content', `${pageId}.json`);
  return existsSync(f) ? json(f) : null;
}

export const listContent = (dir) => existsSync(join(dir, 'content')) ? readdirSync(join(dir, 'content')).filter(f => f.endsWith('.json')) : [];
