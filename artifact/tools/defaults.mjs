// Company-neutral starting records for a new SEO Control Centre workspace.
// Status: Reusable template. These are the framework's own operating recommendations, not Google rules.

/** The 19-step content workflow (see methodology/content-workflow.md). Steps 4, 12 and 16 are the three approvals. */
export const CHECKLIST_STEPS = [
  'Opportunity identified with evidence',
  'Search intent, audience and results page reviewed',
  'Overlap with existing pages checked',
  'Opportunity approval recorded',
  'Content brief written',
  'Required facts and evidence collected',
  'Original contribution recorded',
  'Brief approved and approval to generate granted',
  'Draft created from recorded facts only',
  'Human editorial review passed',
  'Subject-expert and legal review passed where required',
  'Content approval recorded',
  'Metadata, URL, internal links and schema checked',
  'Images, alt text and accessibility checked',
  'Staging, mobile and technical release gate passed',
  'Written publishing approval received',
  'Page published',
  'Live page verified, sitemap checked and URL inspected in Search Console',
  'Analytics verified and first performance review scheduled',
];
export const checklist = () => CHECKLIST_STEPS.map((step, i) => ({ n: i + 1, step, status: 'Not started', evidence: '', by: '', date: '' }));

export const DEFAULT_ROLES = ['SEO lead', 'Founder', 'Product', 'Legal', 'Engineering', 'Operations', 'Marketing', 'Growth'];

const task = (id, phase, title, why, action, owner, priority, extra = {}) => ({
  id, phase, title, why, action, priority, owner, input: '', dependency: '', approvalRequired: '', status: 'Not started', blocker: '',
  evidence: '', next: action, added: '', updated: '', due: '', criteria: '', completionEvidence: '', notes: [], ...extra,
});

/** One starter task per key step of each phase. Companies add their own tasks after the audit. */
export const STARTER_TASKS = [
  task('T-001', '1 Audit', 'Confirm which websites and domains are in scope', 'Every later check depends on the right list of sites', 'List every domain and subdomain; mark which ones are in scope', 'SEO lead', 'P0 – Critical', { criteria: 'Scope list approved by the founder' }),
  task('T-002', '1 Audit', 'Request Search Console and GA4 access', 'Indexing and performance can only be confirmed with Search Console', 'Send the access requests listed under Data & access', 'SEO lead', 'P0 – Critical', { criteria: 'Access tested and recorded under Data & access' }),
  task('T-003', '1 Audit', 'Run the public website audit', 'Find technical, content and data problems before planning anything', 'Use prompts/01-website-audit.md on public pages only', 'SEO lead', 'P1 – High', { criteria: 'Audit report with each finding labelled Confirmed, Possible problem or Decision' }),
  task('T-004', '1.5 Validation', 'Validate the audit findings', 'Stops the team acting on a wrong finding', 'Use prompts/02-audit-validation.md; re-check each finding against evidence', 'SEO lead', 'P1 – High', { criteria: 'Every finding confirmed, corrected or removed' }),
  task('T-005', '1.5 Validation', 'Turn validated findings into owned tasks', 'Findings without owners do not get fixed', 'Add one task per validated finding with owner, priority and completion test', 'SEO lead', 'P1 – High'),
  task('T-006', '2 Research', 'Run the first keyword batch', 'Shows what people search for and how much', 'Use prompts/03-keyword-research.md; add the batch under Performance & keywords', 'SEO lead', 'P1 – High', { criteria: 'Batch recorded with source, date and market for every row' }),
  task('T-007', '2 Research', 'Review the results pages for priority keywords', 'Shows what Google already rewards and what is missing', 'Record who ranks and what they offer; never copy competitor pages', 'SEO lead', 'P2 – Medium'),
  task('T-008', '3 Architecture', 'Draft the page architecture and URL map', 'One page per search job prevents pages competing with each other', 'Use prompts/04-page-architecture.md', 'SEO lead', 'P1 – High'),
  task('T-009', '3 Architecture', 'Get sign-off on the page architecture', 'Nothing should be built on an unapproved plan', 'Send the architecture for written approval', 'Founder', 'P0 – Critical', { approvalRequired: 'Founder', criteria: 'Written sign-off recorded as a decision' }),
  task('T-010', '4 Automation', 'Set up the automation configuration', 'Checks run the same way for every page', 'Copy the example configuration into a private folder and fill it in', 'Engineering', 'P2 – Medium'),
  task('T-011', '4 Automation', 'Run the automation tests and site validation', 'Proves the rules work before anything ships', 'npm test, then validate-site.mjs on the private configuration', 'Engineering', 'P2 – Medium'),
  task('T-012', '5 QA & Publishing', 'Write the first content brief', 'Briefs stop drafts being written from guesses', 'Use prompts/06-content-brief.md for the first approved page', 'SEO lead', 'P1 – High'),
  task('T-013', '5 QA & Publishing', 'Collect the facts the first page needs', 'Drafts may only use recorded, approved facts', 'Ask each owner for the missing items listed in the page record', 'SEO lead', 'P1 – High'),
  task('T-014', '5 QA & Publishing', 'Run technical QA before publishing', 'Catches broken metadata, links and indexing rules', 'Use prompts/07-qa-and-publishing.md and the release gate', 'Engineering', 'P1 – High'),
  task('T-015', '6 Monitoring', 'Inspect every published URL in Search Console', 'Confirms Google can index the page', 'Use URL Inspection; record status, source and date', 'SEO lead', 'P1 – High', { criteria: 'Dated Search Console result recorded for each URL' }),
  task('T-016', '6 Monitoring', 'Run the first monthly review', 'Shows what is working and what to change next', 'Use prompts/08-monitoring-and-monthly-review.md', 'SEO lead', 'P2 – Medium'),
];

export const ROUTINES = [
  { id: 'R1', name: 'Search Console query mining', cadence: 'Monthly', how: 'Search Console > Performance > Queries and Pages. Add new queries as a keyword batch; decide whether to update a page or propose a new one.', lastDone: '', lastBy: '', blockedBy: 'Needs Search Console access' },
  { id: 'R2', name: 'URL Inspection of published and priority URLs', cadence: 'Monthly', how: 'Google visibility > open each URL > record the Search Console result with its date.', lastDone: '', lastBy: '', blockedBy: 'Needs Search Console access' },
  { id: 'R3', name: 'Performance log', cadence: 'Monthly', how: 'Add Search Console, GA4 and conversion numbers as separate records, one per audience.', lastDone: '', lastBy: '', blockedBy: 'Needs Search Console and GA4 access' },
  { id: 'R4', name: 'Google changes check', cadence: 'Monthly', how: 'Check the Search Status Dashboard and Search Central updates; record only changes that could affect your pages, templates, policies or reporting.', lastDone: '', lastBy: '', blockedBy: '' },
  { id: 'R5', name: 'Keyword refresh (external tools)', cadence: 'Quarterly', how: 'Run a new keyword batch for the agreed markets; cluster by intent.', lastDone: '', lastBy: '', blockedBy: '' },
  { id: 'R6', name: 'Competitor and results-page research', cadence: 'Quarterly', how: 'Check who ranks for each target cluster and what they offer; never copy or paraphrase competitor pages.', lastDone: '', lastBy: '', blockedBy: '' },
  { id: 'R7', name: 'Event-based research', cadence: 'When products, pricing or markets change', how: 'Add a batch from sales calls, support questions, objections or product updates.', lastDone: '', lastBy: '', blockedBy: '' },
];

const SECURITY = 'Never record passwords, tokens, API keys or measurement IDs here.';
/** Access checklist, one row per tool and domain. Nothing is requested or connected by default. */
export function accessRows(domains) {
  const rows = []; let n = 0;
  const add = (tool, purpose, property, permission, setup, requestFrom) => rows.push({ id: `A${String(++n).padStart(2, '0')}`, tool, purpose, property, owner: requestFrom, requestFrom, permission,
    why: purpose, setup, access: 'Not requested', connection: 'Not connected', tested: '', verification: 'Unknown', next: 'Request access', security: SECURITY });
  for (const d of domains) add('Google Search Console', 'Indexing status, queries, Page indexing report, URL Inspection, sitemaps', `${d} (Domain property)`, 'Full user (Owner not needed)', 'Settings > Users and permissions > Add user', 'Founder or whoever controls DNS');
  for (const d of domains) add('Google Analytics 4', 'Organic sessions, engaged sessions, key events', d, 'Viewer (Analyst for explorations)', 'Admin > Property access management > Add user', 'Growth or Engineering');
  add('Website source code', 'Read metadata, robots, sitemap and routing rules', domains.join(', '), 'Read access', 'Repository invite (read only)', 'Engineering');
  add('CMS / publishing platform', 'Draft, stage and publish approved pages', domains.join(', '), 'Editor on staging', 'Ask the CMS owner', 'Engineering');
  add('Staging website', 'Check pages before they go live', domains.join(', '), 'Viewer', 'Ask Engineering for the staging address', 'Engineering');
  add('Keyword research tool', 'Search volume, difficulty, results pages', 'All domains', 'Account seat', 'Your chosen tool (see integrations/keyword-tools.md)', 'SEO lead');
  add('Bing Webmaster Tools', 'Bing indexing and queries', domains.join(', '), 'User', 'Import from Search Console', 'Founder');
  return rows;
}
