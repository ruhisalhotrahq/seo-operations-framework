// Test fixtures. Entirely fictional: no real people, customers, technicians, jobs or companies.
// Every record is marked fixture: true, so the generator refuses to release it.
const ok = (value, role, extra = {}) => ({ value, source: 'test fixture', approved_by: 'Fixture Approver', approver_role: role, approved_on: '2026-12-01', ...extra });

const common = (id, title, desc, h1) => ({
  meta_title: ok(title, 'marketing'), meta_description: ok(desc, 'marketing'), h1: ok(h1, 'marketing'),
  primary_cta: ok('Book a demo', 'marketing'), owner: ok('Fixture Owner', 'marketing'), last_reviewed: ok('2026-12-01', 'marketing'),
});

export const P04 = { page_id: 'P04', fixture: true, fields: {
  ...common('P04', 'Repair shop scheduling software for small teams', 'Fixture description: book repair visits, assign technicians and see the whole week on one board, built for small appliance-repair shops.', 'Repair shop scheduling software'),
  product_name: ok('Scheduler', 'product'),
  one_line_definition: ok('Fixture: a booking board that assigns repair visits to technicians.', 'product'),
  who_its_for: ok('Fixture: shop owners who schedule five or more visits a day.', 'marketing'),
  how_it_works_steps: ok(['Fixture step one: add the visit', 'Fixture step two: assign a technician', 'Fixture step three: confirm with the customer'], 'product'),
  deliverable_description: ok('Fixture: a weekly schedule and a visit summary per technician.', 'product'),
  sample_output_image: ok('/images/fixture-sample-report.png', 'product', { sample_data: 'invented' }),
  limitations: ok('Fixture: it does not handle payroll.', 'product'),
  data_and_consent_summary: ok('Fixture: customer contact details are used only to confirm visits; see the privacy policy.', 'legal'),
  faq_items: ok([{ q: 'Fixture question one?', a: 'Fixture answer one.' }, { q: 'Fixture question two?', a: 'Fixture answer two.' }, { q: 'Fixture question three?', a: 'Fixture answer three.' }], 'marketing'),
  related_products: ok(['P05', 'P06'], 'marketing'),
  buying_motions: ok(['Fixture: self-serve setup', 'Fixture: guided setup'], 'product'),
} };

export const P05 = { page_id: 'P05', fixture: true, fields: {
  ...common('P05', 'Dispatch assistant that suggests the next repair visit', 'Fixture description: the dispatch assistant suggests which technician should take each visit and drafts customer updates for review.', 'Dispatch assistant'),
  product_name: ok('Dispatch assistant', 'product'),
  one_line_definition: ok('Fixture: an assistant that suggests visit assignments and drafts updates.', 'product'),
  who_its_for: ok('Fixture: shops without a full-time dispatcher.', 'marketing'),
  how_it_works_steps: ok(['Fixture: it reads the day board', 'Fixture: it suggests an assignment', 'Fixture: a person confirms it'], 'product'),
  deliverable_description: ok('Fixture: a suggested plan for the day with reasons.', 'product'),
  sample_output_image: ok('/images/fixture-dispatch-summary.png', 'product', { sample_data: 'invented' }),
  limitations: ok('Fixture: the assistant never assigns a visit without a person confirming it.', 'product'),
  data_and_consent_summary: ok('Fixture: customer data stays in the shop account.', 'legal'),
  faq_items: ok([{ q: 'Fixture assistant question one?', a: 'Fixture.' }, { q: 'Fixture assistant question two?', a: 'Fixture.' }, { q: 'Fixture assistant question three?', a: 'Fixture.' }], 'marketing'),
  related_products: ok(['P04', 'P06'], 'marketing'),
  recording_and_ai_disclosure: ok('Fixture: suggestions are AI-generated and labelled as such.', 'legal'),
} };

export const P02 = { page_id: 'P02', fixture: true, fields: {
  ...common('P02', 'About the company and how we check listings', 'Fixture description: who runs the company, where it is registered, how listings are checked and how to report a concern.', 'About the company'),
  company_description: ok('Fixture: scheduling software for appliance-repair shops.', 'founder'),
  legal_entity_name: ok('Fixture Legal Entity Private Limited', 'legal'),
  registered_location: ok('Fixture City, Fixture Country', 'legal'),
  leadership: ok([{ name: 'Fixture Leader', role: 'Founder' }], 'individual'),
  verification_process: ok('Fixture: each shop is checked before its jobs go live.', 'product'),
  report_concern_contact: ok('report@kettlewick.example', 'product'),
  contact_details: ok('hello@kettlewick.example', 'founder'),
} };

export const P08 = { page_id: 'P08', fixture: true, fields: {
  ...common('P08', 'Appliance repair shop scheduling: a practical guide', 'Fixture description: how small appliance repair shop scheduling works, with a framework and the mistakes to avoid in a busy week.', 'Appliance repair shop scheduling guide'),
  direct_answer: ok('Fixture: good scheduling means fewer idle hours and fewer missed visits.', 'marketing'),
  original_insight: ok('Fixture: an original observation approved by the founder.', 'founder'),
  steps_or_framework: ok(['Fixture step A', 'Fixture step B'], 'marketing'),
  common_mistakes: ok(['Fixture mistake A'], 'marketing'),
  product_bridge: ok('Fixture: how the Scheduler fits.', 'marketing'),
  author: ok({ name: 'Fixture Author' }, 'individual'),
  sources: ok([{ title: 'Fixture source', source_url: 'https://example.org/report', checked_on: '2026-12-01' }], 'marketing'),
  published_date: ok('2026-12-01', 'marketing'),
  market_emphasis: ok('Market A', 'founder'),
} };

// Fictional jobs for the JobPosting gate.
export const jobs = {
  good: { url: '/jobs/fixture-1', title: 'Appliance Technician', status: 'open', employer: { name: 'Fixture Studio', approvedForListing: true }, location: { city: 'Fixture City', country: 'IN' }, description: 'Fixture job description. '.repeat(20), datePosted: '2026-11-20', validThrough: '2027-01-31', validThroughSource: 'employer', applyUrl: 'https://kettlewick.example/book/fixture-1', employmentType: 'FULL_TIME' },
  placeholder: { url: '/jobs/fixture-2', title: 'SR_fixtureco_field_123', status: 'open', employer: { name: 'Fixture Co', approvedForListing: true }, location: { city: 'X', country: 'IN' }, description: 'x'.repeat(400), datePosted: '2026-11-20', validThrough: '2027-01-31', validThroughSource: 'employer', applyUrl: 'https://kettlewick.example/book/2' },
  derivedDate: { url: '/jobs/fixture-3', title: 'Field Lead', status: 'open', employer: { name: 'Fixture Co', approvedForListing: true }, remote: true, applicantCountry: 'IN', description: 'x'.repeat(400), datePosted: '2026-11-20', validThrough: '2027-01-19', validThroughSource: 'posted+60', applyUrl: 'https://kettlewick.example/book/3' },
  expired: { url: '/jobs/fixture-4', title: 'Repair Technician', status: 'open', employer: { name: 'Fixture Co', approvedForListing: true }, location: { city: 'X', country: 'IN' }, description: 'x'.repeat(400), datePosted: '2026-08-01', validThrough: '2026-10-01', validThroughSource: 'employer', applyUrl: 'https://kettlewick.example/book/4' },
  unapprovedEmployer: { url: '/jobs/fixture-5', title: 'Repair Technician', status: 'open', employer: { name: 'Fixture Co', approvedForListing: false }, location: { city: 'X', country: 'IN' }, description: 'x'.repeat(400), datePosted: '2026-11-20', validThrough: '2027-01-31', validThroughSource: 'employer', applyUrl: 'https://kettlewick.example/book/5' },
};
