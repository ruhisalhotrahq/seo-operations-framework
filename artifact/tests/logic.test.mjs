import { createRequire } from "module"; import assert from "node:assert/strict"; import { test } from "node:test"; import { readFileSync } from "fs";
const S = createRequire(import.meta.url)("../source/logic.js");
const seed = JSON.parse(readFileSync(new URL("../../examples/synthetic-company/workspace.json", import.meta.url), "utf8"));
const P = (id) => structuredClone(seed.pages.find((p) => p.id === id));
const Q = structuredClone(seed.questions);
const approveAll = (qs) => qs.map((q) => ({ ...q, status: "Approved" }));

test("no page before 'Ready to generate' passes the generation gate (nothing premature)", () => {
  const ready = S.STAGES.indexOf("Ready to generate");
  for (const p of seed.pages.filter((x) => S.STAGES.indexOf(x.stage) < ready)) assert.equal(S.generationGate(p, Q).ok, false, p.id);
});
test("gate names the real reasons for P04", () => {
  const r = S.generationGate(P("P04"), Q).reasons.join(" | ");
  for (const s of ["content brief", "Missing information: limitations", "original contribution", "Decision D1"]) assert.match(r, new RegExp(s, "i"));
});
test("gate opens only when opportunity + brief approved, info available, original contribution named and decisions approved", () => {
  const p = P("P04");
  p.approvals.opportunity = { status: "Approved", by: "Founder", date: "2027-01-05" };
  assert.equal(S.generationGate(p, approveAll(Q)).ok, false, "brief + info still missing");
  p.approvals.brief = { status: "Approved", by: "SEO lead", date: "2027-01-06" };
  p.info = p.info.map((i) => ({ ...i, state: i.state === "Missing" || i.state === "Conflicting" ? "Available (unapproved)" : i.state, value: i.value || "x", source: i.source || "y" }));
  assert.equal(S.generationGate(p, approveAll(Q)).ok, false, "no original contribution");
  p.originality = { type: "Actual product demonstration", insight: "Walkthrough of a sample day board" };
  assert.equal(S.generationGate(p, Q).ok, false, "D1 not approved");
  assert.equal(S.generationGate(p, approveAll(Q)).ok, true);
});
test("an unanswered question never counts as approved", () => {
  const p = { ...P("P02"), deps: ["D0"] }; const qs = Q.map((q) => q.id === "D0" ? { ...q, status: "Answered – awaiting approval", response: "Looks fine" } : q);
  assert.ok(S.depsState(p, qs).open.includes("D0"));
  assert.ok(S.validateQuestionDecision({ status: "Approved", approvedBy: "", approvalDate: "", decision: "" }).length >= 2);
});
test("approvals require approver and date", () => {
  assert.ok(S.validateApproval({ status: "Approved" }).length === 2);
  assert.deepEqual(S.validateApproval({ status: "Approved", by: "Founder (A)", date: "2027-01-01" }), []);
});
test("stage movement is gated: no draft, no content approval, no publishing without written approval and live check", () => {
  const p = P("P04"); const ctx = { questions: approveAll(Q), url: null };
  assert.equal(S.canMoveTo(p, S.STAGES.indexOf("Ready to generate"), ctx).ok, false);
  assert.equal(S.canMoveTo({ ...p, approvals: { ...p.approvals, opportunity: { status: "Requested" } }, stage: "Opportunity identified" }, S.STAGES.indexOf("Information collection"), ctx).ok, false);
  assert.equal(S.canMoveTo(p, S.STAGES.indexOf("Published"), ctx).ok, false);
  assert.equal(S.canMoveTo(p, 0, ctx).ok, true, "moving back is allowed");
  const live = P("P13"); assert.equal(S.canMoveTo(live, S.STAGES.indexOf("Performance monitoring"), ctx).ok, false, "needs a GSC result");
  const url = { inspections: [{ status: "Indexed", source: S.INDEX_SOURCES[0], date: "2027-02-01" }] };
  assert.equal(S.canMoveTo(live, S.STAGES.indexOf("Performance monitoring"), { ...ctx, url }).ok, true);
});
test("indexation can't be fabricated", () => {
  assert.ok(S.validateIndexResult({ status: "Indexed", source: "", date: "" }).length >= 2);
  assert.ok(S.validateIndexResult({ status: "Indexed", source: S.INDEX_SOURCES[0], date: "2027-01-01", note: "checked with site: search" }).length === 1);
  assert.deepEqual(S.validateIndexResult({ status: "Indexed", source: S.INDEX_SOURCES[1], date: "2027-01-01" }), []);
  assert.deepEqual(S.validateIndexResult({ status: "GSC access unavailable" }), []);
  for (const u of seed.urls) for (const r of u.inspections || []) assert.deepEqual(S.validateIndexResult(r), [], u.url);
});
test("task completion needs evidence", () => {
  assert.equal(S.validateTaskChange({}, "Completed", "").length, 1);
  assert.equal(S.validateTaskChange({}, "Completed", "Link to export").length, 0);
});
test("CSV import parses Search Console exports", () => {
  const rows = S.parseCsv('Top queries,Clicks,Impressions,CTR,Position\n"repair shop scheduling",12,340,3.5%,4.2\n');
  assert.equal(rows[0]["top queries"], "repair shop scheduling"); assert.equal(S.num(rows[0].impressions), 340); assert.equal(S.ctr(12, 340).toFixed(4), "0.0353");
});
test("task buckets", () => {
  const t = seed.tasks;
  const b = (id, me) => S.taskBucket(t.find((x) => x.id === id), me);
  assert.equal(b("T-103", "SEO lead"), "Waiting for approval"); assert.equal(b("T-101", "SEO lead"), "Blocked");
  assert.equal(b("T-105", "SEO lead"), "My tasks"); assert.equal(b("T-104", "SEO lead"), "Waiting for someone else");
  assert.equal(b("T-106", "SEO lead"), "Completed");
});
test("published example page passed every gate and has a dated Search Console result", () => {
  const p = P("P06"); const url = seed.urls.find((u) => u.pageId === "P06");
  assert.equal(S.generationGate(p, Q).ok, true);
  assert.equal(S.contentApproval(p).ok, true);
  assert.equal(S.indexStatus(url), "Indexed");
  assert.equal(S.canMoveTo({ ...p, stage: "Published" }, S.STAGES.indexOf("Performance monitoring"), { questions: Q, url }).ok, true);
});
test("workspace carries company values in meta, not in code", () => {
  for (const k of ["domains", "audiences", "roles", "checklist"]) assert.ok(Array.isArray(seed.meta[k]) && seed.meta[k].length, k);
  assert.equal(seed.meta.checklist.length, 19);
});
