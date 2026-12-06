// Scans any value (page model, schema, content record) for personal or privacy-restricted data.
// Rules are passed in so the forbidden sources stay in site configuration.
import { allStrings, allKeys } from './lib/text.mjs';

const EMAIL = /[A-Z0-9._%+-]+@([A-Z0-9.-]+\.[A-Z]{2,})/gi;
const PHONE = /(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b|\+\d{1,3}[\s-]?\(?\d{2,4}\)?[\s-]?\d{3,4}[\s-]?\d{3,4}/g;
const DEFAULT_PROFILE_URLS = [/linkedin\.com\/in\//i, /github\.com\/[a-z0-9-]+\/?$/i];

export const DEFAULT_PRIVACY_RULES = {
  allowedEmailDomains: [],          // e.g. the site's own monitored addresses
  forbiddenKeys: ['employment_history', 'work_history', 'alumniOf', 'worksFor', 'knowsAbout', 'date_of_birth', 'home_address', 'personal_email', 'personal_phone'],
  forbiddenSources: [],             // source identifiers that may never feed a page (set per company)
  profileUrlPatterns: [],           // extra regex strings for personal-profile URLs (e.g. a company's own public profile domain)
};

export function scanPrivacy(value, rules = DEFAULT_PRIVACY_RULES) {
  const findings = [];
  for (const k of allKeys(value)) if (rules.forbiddenKeys.includes(k)) findings.push({ severity: 'error', code: 'privacy-forbidden-key', message: `Forbidden data field "${k}" present` });
  for (const { path, value: s } of allStrings(value)) {
    for (const m of s.matchAll(EMAIL)) if (!rules.allowedEmailDomains.includes(m[1].toLowerCase())) findings.push({ severity: 'error', code: 'privacy-email', message: `Personal email address at ${path}` });
    if ((s.match(PHONE) || []).length) findings.push({ severity: 'error', code: 'privacy-phone', message: `Phone number at ${path}` });
    for (const re of [...DEFAULT_PROFILE_URLS, ...(rules.profileUrlPatterns || []).map((x) => new RegExp(x, 'i'))]) if (re.test(s)) findings.push({ severity: 'error', code: 'privacy-profile-url', message: `Personal profile link at ${path}` });
    if (/(^|\.)source$/.test(path) && rules.forbiddenSources.some(f => s.toLowerCase().includes(f))) findings.push({ severity: 'error', code: 'privacy-forbidden-source', message: `Forbidden data source "${s}" at ${path}` });
  }
  return findings;
}
