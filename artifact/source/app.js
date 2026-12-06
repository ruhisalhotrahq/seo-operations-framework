/* SEO Control Centre — application. Data lives in the artifact's shared database (db capability).
   Every value from storage is escaped before it reaches HTML. */
{
const S = window.SEO;
const COLS = ["tasks", "pages", "questions", "urls", "batches", "kwdecisions", "updates", "access", "routines", "perf", "history"];
const st = { db: null, user: null, uid: null, canWrite: null, readOnly: false, mode: "loading", meta: null, d: Object.fromEntries(COLS.map((c) => [c, []])),
  view: "home", open: null, drawer: null, f: { tasks: "My tasks", pages: "All", vis: "All", batch: null, kwf: "Open" }, names: {}, sample: null, downloads: null, loaded: new Set(), stale: false };
try { st.me = localStorage.getItem("seo-me") || "SEO lead"; } catch { st.me = "SEO lead"; }
const $ = (s) => document.querySelector(s);
const h = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const nowIso = () => new Date().toISOString();
const byId = (col, id) => st.d[col].find((r) => r.id === id);
const PRI = { "P0 – Critical": 0, "P1 – High": 1, "P2 – Medium": 2, "P3 – Low": 3 };
const toast = (m) => { const t = document.createElement("div"); t.className = "toast"; t.textContent = m; document.body.appendChild(t); setTimeout(() => t.remove(), 2600); };
const chipFor = (s) => {
  const v = String(s || "");
  const cls = /Blocked|FAILED|Missing|Conflicting|Rejected|Noindex|robots|HTTP|Canonical|Not indexed|Crawled|Discovered/i.test(v) ? "pink"
    : /Completed|Approved|Indexed$|Passed|Done/i.test(v) ? "ok" : /Awaiting|Requested|Answered|In progress|Tested locally|Available/i.test(v) ? "amber" : /GSC access|Not checked|Unknown/i.test(v) ? "" : "sky";
  return `<span class="chip ${cls}">${h(v || "—")}</span>`;
};

/* ---------------- storage ---------------- */
async function init() {
  const withTimeout = (p, ms) => Promise.race([p, new Promise((r) => setTimeout(() => r(null), ms))]);
  st.db = await withTimeout(claude.use("db"), 10000).catch(() => null);
  st.user = await withTimeout(claude.use("user"), 10000).catch(() => null);
  claude.use("sample").then((x) => { st.sample = x; }).catch(() => {});
  claude.use("downloads").then((x) => { st.downloads = x; }).catch(() => {});
  if (st.user) {
    try { st.uid = await st.user.id(); } catch {}
    try { st.canWrite = await st.user.can("data.write"); } catch {}
  }
  if (!st.db) return loadSnapshot("Shared storage isn't available in this view (for example when signed out). You are looking at a read-only copy of the starting workspace (workspace.json).");
  st.mode = "shared";
  const timer = setTimeout(() => { st.stale = true; render(); }, 10000);
  st.db.doc("meta/info").onSnapshot((s) => { st.meta = s.exists ? s.data() : null; st.loaded.add("meta"); if (!s.metadata.fromCache) { clearTimeout(timer); st.stale = false; } render(); }, (e) => { st.loaded.add("meta"); render(); });
  for (const c of COLS) {
    st.db.collection(c).onSnapshot((snap) => { st.d[c] = snap.docs.map((d) => d.data()); st.loaded.add(c); render(); }, () => { st.loaded.add(c); render(); });
  }
}
async function loadSnapshot(msg) {
  st.mode = "snapshot"; st.readOnly = true; st.banner = msg;
  try {
    const s = await (await fetch("workspace.json")).json();
    st.meta = s.meta; for (const c of COLS) st.d[c] = s[c] || [];
  } catch { st.banner += " The snapshot file could not be loaded either."; }
  render();
}
// Company-specific lists come from meta/info (built from company-configuration.json), never from code.
const DOMAINS = () => (st.meta && st.meta.domains && st.meta.domains.length ? st.meta.domains : ["example.com"]);
const AUD = () => (st.meta && st.meta.audiences && st.meta.audiences.length ? st.meta.audiences : ["Primary audience", "Secondary audience"]);
const ROLES = () => (st.meta && st.meta.roles && st.meta.roles.length ? st.meta.roles : ["SEO lead", "Founder", "Product", "Legal", "Engineering", "Operations", "Marketing", "Growth"]);
const writable = () => st.mode === "shared" && !st.readOnly && st.canWrite !== false;
const why = () => st.mode !== "shared" ? "Read-only: shared storage is not available in this view." : st.canWrite === false ? "Read-only: your access level can view but not change this tracker. Ask the owner for Contributor access." : "";
async function put(col, rec) {
  if (!writable()) { toast(why() || "Read-only"); throw new Error("readonly"); }
  rec = JSON.parse(JSON.stringify(rec)); rec.updatedAt = nowIso(); rec.updatedBy = st.uid || "";
  for (let i = 0; i < 4; i++) {
    try { await st.db.doc(`${col}/${rec.id}`).set(rec); return rec; }
    catch (e) {
      if (e && e.code === "invalid_argument" && st.canWrite == null) { st.readOnly = true; render(); toast("Your access is read-only."); throw e; }
      if (e && (e.code === "resource_exhausted" || e.code === "unavailable") && i < 3) { await new Promise((r) => setTimeout(r, 800 * (i + 1) + Math.random() * 400)); continue; }
      toast("Could not save: " + (e && e.message || "error")); throw e;
    }
  }
}
async function log(entity, recId, field, from, to, note) {
  if (!writable()) return;
  const id = `H${Date.now()}${Math.random().toString(36).slice(2, 6)}`;
  try { await st.db.doc(`history/${id}`).set({ id, at: nowIso(), entity, recId, field, from: String(from ?? ""), to: String(to ?? ""), by: st.uid || "", byName: "", note: note || "" }); } catch {}
}
async function change(col, rec, field, value, note, entity) {
  const before = JSON.stringify(rec[field] ?? "");
  const next = { ...rec, [field]: value };
  await put(col, next);
  await log(entity || col, rec.id, field, before.length > 160 ? before.slice(0, 157) + "…" : before.replace(/^"|"$/g, ""), typeof value === "object" ? JSON.stringify(value).slice(0, 160) : value, note);
  return next;
}
async function resolveNames(ids) {
  if (!st.user || !ids.length) return;
  const need = ids.filter((i) => i && !(i in st.names));
  if (!need.length) return;
  try { const ps = await st.user.profiles(need); for (const i of need) st.names[i] = (ps[i] && ps[i].name) || "Someone"; render(); } catch {}
}
const who = (r) => r.byName || (r.by ? (st.names[r.by] || "Someone") : "Someone");

/* ---------------- setup / backup ---------------- */
async function setupFromSnapshot(dataObj, label) {
  const total = COLS.reduce((n, c) => n + (dataObj[c] || []).length, 0) + 1;
  let done = 0; const bar = (t) => { const el = $("#setupmsg"); if (el) el.textContent = t; };
  for (const c of COLS) for (const rec of dataObj[c] || []) {
    for (let i = 0; i < 5; i++) {
      try { await st.db.doc(`${c}/${rec.id}`).set(rec); break; }
      catch (e) { if (i === 4 || !(e && (e.code === "resource_exhausted" || e.code === "unavailable"))) { bar(`Stopped at ${c}/${rec.id}: ${e && e.message}. Run setup again to continue.`); throw e; } await new Promise((r) => setTimeout(r, 1500 * (i + 1))); }
    }
    done++; if (done % 5 === 0) bar(`Saving ${done} of ${total} records…`);
    await new Promise((r) => setTimeout(r, 60));
  }
  await st.db.doc("meta/info").set({ ...dataObj.meta, importedAt: nowIso(), importedBy: st.uid || "", importLabel: label });
  await log("All", "—", "Tracker data", "", label, "Imported into shared storage");
  bar("Done."); toast("Workspace loaded");
}
function exportData() {
  const out = { exportedAt: nowIso(), meta: st.meta };
  for (const c of COLS) out[c] = st.d[c];
  return JSON.stringify(out, null, 1);
}

/* ---------------- derived ---------------- */
const openTasks = () => st.d.tasks.filter((t) => t.status !== "Completed");
const openQs = () => st.d.questions.filter((q) => q.status !== "Approved" && q.status !== "Rejected" && q.status !== "Superseded");
const urlForPage = (p) => st.d.urls.find((u) => u.pageId === p.id && !/pattern/i.test(u.url)) || null;
const gateOf = (p) => S.generationGate(p, st.d.questions);
function pageRequests() {
  const out = [];
  for (const p of st.d.pages) for (const [k, a] of Object.entries(p.approvals || {})) if (a && a.status === "Requested")
    out.push({ page: p, kind: k, team: k === "opportunity" || k === "founder" || k === "brief" ? "Founder" : k === "product" ? "Product" : k === "legal" ? "Legal" : k === "publishing" ? "Founder" : "Marketing / SEO" });
  return out;
}

/* ---------------- views ---------------- */
function render() {
  { const el = document.getElementById("site"); if (el) el.textContent = st.meta && st.meta.domains ? st.meta.domains.join(" · ") : ""; }
  const nav = $("#nav"); const view = st.view;
  nav.querySelectorAll("a").forEach((a) => { a.toggleAttribute("aria-current", a.getAttribute("href") === "#" + view); if (a.getAttribute("href") === "#" + view) a.setAttribute("aria-current", "page"); });
  const m = $("#main");
  const needSetup = st.mode === "shared" && st.loaded.has("meta") && !st.meta;
  let html = "";
  if (st.banner) html += `<div class="banner">${h(st.banner)}</div>`;
  if (st.stale) html += `<div class="banner">Shared storage hasn't answered yet; what you see may be out of date.</div>`;
  if (st.mode === "shared" && st.canWrite === false) html += `<div class="banner"><b>View-only access.</b> You can read everything but not change it.</div>`;
  if (st.mode === "loading" || (st.mode === "shared" && !st.loaded.has("meta"))) { m.innerHTML = html + `<p class="muted">Connecting to shared storage…</p>`; return; }
  if (needSetup) { m.innerHTML = html + setupView(); return; }
  html += ({ home: homeView, tasks: tasksView, pages: pagesView, approvals: approvalsView, visibility: visView, performance: perfView }[view] || homeView)();
  m.innerHTML = html;
  renderLayer();
  const ids = new Set(); st.d.history.forEach((x) => x.by && ids.add(x.by)); st.d.tasks.forEach((t) => (t.notes || []).forEach((n) => n.by && ids.add(n.by)));
  resolveNames([...ids]);
}
function setupView() {
  const can = writable();
  return `<section class="card" style="max-width:720px"><h1>Set up the shared workspace</h1>
  ${st.d.tasks.length ? `<p class="banner">A previous setup didn't finish (${st.d.tasks.length} tasks saved so far). Run it again: it safely overwrites the same records.</p>` : ""}
  <p class="soft">Shared storage for this Control Centre is empty. Load this company's starting workspace (workspace.json: tasks, pages, decisions and questions, URLs, keyword batches, Google changes and access items). This is done once; after that, everyone with access sees and edits the same records.</p>
  ${can ? `<button class="btn" data-act="setup">Load the starting workspace into shared storage</button>` : `<p class="block">${h(why() || "Only people who can edit this tracker can load the data.")}</p>`}
  <p id="setupmsg" class="muted small"></p></section>`;
}

/* HOME */
function homeView() {
  const tasks = openTasks(); const mine = tasks.filter((t) => S.taskBucket(t, st.me) === "My tasks");
  const blocked = tasks.filter((t) => t.status === "Blocked");
  const waiting = tasks.filter((t) => S.taskBucket(t, st.me) === "Waiting for someone else");
  const qs = openQs(); const byTeam = {};
  for (const q of qs) byTeam[q.team] = (byTeam[q.team] || 0) + 1;
  for (const t of waiting) { const tm = S.teamOf(t.owner); byTeam[tm] = (byTeam[tm] || 0) + 1; }
  const pages = st.d.pages; const newPages = pages.filter((p) => p.origin !== "Existing live page");
  const ready = newPages.filter((p) => p.stage === "Publishing approval" && S.approved(p.approvals.publishing)).length;
  const pub = newPages.filter((p) => ["Published", "Indexation check", "Performance monitoring"].includes(p.stage));
  const needIdx = pub.filter((p) => !S.hasIndexResult(urlForPage(p)));
  const top = ((st.meta && st.meta.top) || st.d.tasks.filter((t) => String(t.priority || "").startsWith("P0") && t.status !== "Completed").slice(0, 5).map((t) => t.id)).map((id) => byId("tasks", id)).filter((t) => t && t.status !== "Completed");
  const pri = [...top, ...tasks.filter((t) => !top.includes(t) && PRI[t.priority] === 0).sort((a, b) => a.id.localeCompare(b.id))].slice(0, 7);
  const first = pri[0];
  const gsc = st.d.access.find((a) => /Search Console/.test(a.tool));
  const failed = pages.filter((p) => p.p5gate === "FAILED QA");
  return `<h1>What's happening with SEO</h1>
  <p class="soft" style="max-width:70ch;margin:10px 0 0">${tasks.length} open actions · ${blocked.length} blocked · ${newPages.length} new pages planned, ${pub.length} published · Search Console: <b>${h(gsc && gsc.connection === "Connected" ? "connected" : "not connected yet")}</b>. Nothing is marked approved, published or indexed without evidence.</p>
  <div class="hero">
    ${first ? `<div class="next"><div class="k">Most important next action · ${h(first.id)}</div><h2>${h(first.title)}</h2><p class="soft" style="margin:0 0 10px">${h(first.next || first.action)}</p>
      <div class="row"><span class="chip sky">${h(first.owner)}</span>${chipFor(first.status)}</div><div style="margin-top:14px"><button class="btn" data-act="opentask" data-id="${h(first.id)}">Open this task</button></div></div>` : `<div class="next"><h2>No open priority actions</h2></div>`}
    <div class="card"><h3>Who we're waiting for</h3><div class="list" style="margin-top:10px">${S.TEAMS.map((t) => `<div class="row sp"><span>${h(t)}</span><span class="chip ${byTeam[t] ? "amber" : ""}">${byTeam[t] || 0} open</span></div>`).join("")}</div>
      <p class="muted tiny" style="margin:10px 0 0">Open questions plus tasks owned by that team.</p></div>
  </div>
  <div class="grid g4">
    <div class="card click stat" data-go="tasks" data-f="My tasks"><span class="n">${mine.length}</span><span class="l">Need your attention</span><span class="muted small">Tasks you (${h(st.me)}) can act on now</span></div>
    <div class="card click stat" data-go="tasks" data-f="Blocked"><span class="n" style="color:var(--pink)">${blocked.length}</span><span class="l">Blocked</span><span class="muted small">Each card says what is in the way</span></div>
    <div class="card click stat" data-go="approvals"><span class="n">${qs.length + pageRequests().length}</span><span class="l">Questions & approvals open</span><span class="muted small">Unanswered never counts as approved</span></div>
    <div class="card click stat" data-go="pages"><span class="n">${ready}</span><span class="l">Pages ready to publish</span><span class="muted small">${failed.length} failed QA · ${newPages.filter((p) => !gateOf(p).ok).length} blocked from generation</span></div>
  </div>
  <div class="sec"><h2>Prioritised actions</h2><a href="#tasks" class="small">All tasks</a></div>
  <div class="list">${pri.slice(1).map(taskRow).join("") || `<p class="muted">Nothing else at top priority.</p>`}</div>
  <div class="sec"><h2>Indexation checks</h2><a href="#visibility" class="small">Google visibility</a></div>
  <div class="card">${needIdx.length ? needIdx.map((p) => `<div class="row sp"><span>${h(p.name)} <span class="muted small">${h(p.url)}</span></span><button class="btn ghost" data-act="openurl" data-id="${h((urlForPage(p) || {}).id || "")}">Record GSC result</button></div>`).join("")
    : `<p class="soft" style="margin:0">No newly published pages are waiting for an indexation check. ${st.d.urls.filter((u) => S.indexStatus(u) === "GSC access unavailable").length} existing URLs can't be checked until Search Console access exists.</p>`}</div>`;
}
function taskRow(t) {
  return `<div class="item click" data-act="opentask" data-id="${h(t.id)}" style="cursor:pointer"><div class="row sp"><b>${h(t.title)}</b>${chipFor(t.status)}</div>
  <div class="row small" style="margin-top:6px"><span class="chip sky">${h(t.owner)}</span><span class="muted">${h(t.priority)} · ${h(t.id)}</span></div>
  ${t.status === "Blocked" && t.blocker ? `<div class="block" style="margin-top:6px">${h(t.blocker)}</div>` : ""}<div class="small soft" style="margin-top:6px">Next: ${h(t.next)}</div></div>`;
}

/* MY TASKS */
const BUCKETS = ["My tasks", "Waiting for someone else", "Waiting for approval", "Blocked", "Completed"];
function tasksView() {
  const all = st.d.tasks.slice().sort((a, b) => (PRI[a.priority] ?? 9) - (PRI[b.priority] ?? 9) || a.id.localeCompare(b.id));
  const counts = Object.fromEntries(BUCKETS.map((b) => [b, all.filter((t) => S.taskBucket(t, st.me) === b).length]));
  const q = (st.f.tq || "").toLowerCase();
  const list = all.filter((t) => S.taskBucket(t, st.me) === st.f.tasks && (!q || JSON.stringify(t).toLowerCase().includes(q)));
  const roles = ROLES();
  return `<div class="sec" style="margin-top:0"><h1>My tasks</h1><div class="row"><label for="me" style="margin:0">I am</label><select id="me" style="width:auto">${roles.map((r) => `<option ${r === st.me ? "selected" : ""}>${h(r)}</option>`).join("")}</select></div></div>
  <p class="soft small">Only actionable work. Open a task to see why it matters, who does it, what's in the way and to update it.</p>
  <div class="filters">${BUCKETS.map((b) => `<button data-act="ftask" data-f="${h(b)}" aria-pressed="${b === st.f.tasks}">${h(b)} · ${counts[b]}</button>`).join("")}</div>
  <input id="tq" placeholder="Search tasks" value="${h(st.f.tq || "")}" style="max-width:360px;margin-bottom:12px">
  <div class="list">${list.map(taskCard).join("") || `<p class="muted">Nothing here.</p>`}</div>`;
}
function taskCard(t) {
  const open = st.open === "t:" + t.id;
  return `<details class="item" ${open ? "open" : ""} data-tog="t:${h(t.id)}"><summary><div class="row sp"><b>${h(t.title)}</b>${chipFor(t.status)}</div>
    <div class="row small" style="margin-top:6px"><span class="chip sky">${h(t.owner)}</span><span class="muted">${h(t.priority)} · ${h(t.id)} · Phase ${h(t.phase)}</span></div>
    ${t.blocker && t.blocker !== "—" && t.status !== "Completed" ? `<div class="block" style="margin-top:6px">${h(t.blocker)}</div>` : ""}
    <div class="small soft" style="margin-top:6px"><b style="color:var(--ink)">Next:</b> ${h(t.next)}</div></summary>
    ${open ? `<dl class="kv"><dt>What needs to happen</dt><dd>${h(t.action)}</dd><dt>Why it matters</dt><dd>${h(t.why)}</dd><dt>Who</dt><dd>${h(t.owner)}</dd>
      <dt>Needs</dt><dd>${h(t.input)}</dd><dt>Depends on</dt><dd>${h(t.dependency)}</dd><dt>Approval required</dt><dd>${h(t.approvalRequired)}</dd>
      <dt>Done when</dt><dd>${h(t.criteria)}</dd><dt>Completion evidence</dt><dd>${h(t.completionEvidence || "—")}</dd><dt>Evidence / source</dt><dd>${h(t.evidence)}</dd>
      <dt>Due</dt><dd>${h(t.due || "No agreed date")}</dd><dt>Added · updated</dt><dd>${h(t.added)} · ${h((t.updatedAt || t.updated || "").slice(0, 10))}</dd></dl>
      <div class="row" style="margin-top:12px"><button class="btn" data-act="taskstatus" data-id="${h(t.id)}" ${writable() ? "" : "disabled title='" + h(why()) + "'"}>Update status</button><button class="btn ghost" data-act="tasknote" data-id="${h(t.id)}" ${writable() ? "" : "disabled"}>Add note</button></div>
      ${(t.notes || []).length ? `<h3 style="margin-top:14px">Notes</h3>${t.notes.map((n) => `<p class="small" style="margin:6px 0"><span class="muted">${h(n.at.slice(0, 16).replace("T", " "))} · ${h(n.byName || st.names[n.by] || "Someone")}</span><br>${h(n.text)}</p>`).join("")}` : ""}
      ${historyFor(t.id)}` : ""}</details>`;
}
function historyFor(id) {
  const hs = st.d.history.filter((x) => x.recId === id).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 12);
  return hs.length ? `<h3 style="margin-top:14px">Change history</h3>${hs.map((x) => `<p class="tiny soft" style="margin:4px 0">${h(x.at.slice(0, 16).replace("T", " "))} · ${h(who(x))}: ${h(x.field)} ${x.from ? "“" + h(x.from) + "” → " : "→ "}“${h(x.to)}”${x.note ? " · " + h(x.note) : ""}</p>`).join("")}` : "";
}

/* CONTENT PAGES */
const PF = ["All", "Needs information", "Waiting for approval", "Ready to generate", "In review", "Published"];
function pageFilter(p, f) {
  if (f === "All") return true;
  if (f === "Published") return ["Published", "Indexation check", "Performance monitoring"].includes(p.stage);
  if (f === "Ready to generate") return gateOf(p).ok && p.origin !== "Existing live page";
  if (f === "In review") return ["Draft", "Content review", "Technical QA", "Publishing approval"].includes(p.stage);
  if (f === "Waiting for approval") return Object.values(p.approvals || {}).some((a) => a.status === "Requested");
  if (f === "Needs information") return S.infoState(p).missing.length + S.infoState(p).conflicting.length > 0;
}
function pagesView() {
  const counts = S.STAGES.map((s) => st.d.pages.filter((p) => p.stage === s).length);
  return `<div class="sec" style="margin-top:0"><h1>Content pages</h1><button class="btn" data-act="addpage" ${writable() ? "" : "disabled"}>Add a page idea</button></div>
  <p class="soft small" style="max-width:75ch">Every page moves along one channel. Full content can only be generated after the opportunity and brief are approved, the required information is in, an original contribution is named and its decisions are answered. Three separate approvals: opportunity, content, publishing.</p>
  <div class="channel">${S.STAGES.map((s, i) => `<div class="buoy ${counts[i] ? "now" : ""}"><i></i>${h(s)}<b style="color:var(--ink)">${counts[i]}</b></div>`).join("")}</div>
  <div class="filters">${PF.map((f) => `<button data-act="fpage" data-f="${h(f)}" aria-pressed="${f === st.f.pages}">${h(f)}</button>`).join("")}</div>
  <div class="grid g3">${st.d.pages.filter((p) => pageFilter(p, st.f.pages)).sort((a, b) => a.id.localeCompare(b.id, "en", { numeric: true })).map(pageCard).join("") || `<p class="muted">No pages match.</p>`}</div>`;
}
function approvalSummary(p) {
  const a = p.approvals || {}; const c = S.contentApproval(p);
  return `Opportunity: ${h(a.opportunity?.status || "—")} · Content: ${4 - c.pending.length}/4 · Publishing: ${h(a.publishing?.status || "—")}`;
}
function pageCard(p) {
  const inf = S.infoState(p); const g = gateOf(p); const existing = p.origin === "Existing live page";
  return `<div class="card click" data-act="openpage" data-id="${h(p.id)}"><div class="row sp"><span class="muted small">${h(p.id)}</span>${chipFor(p.stage)}</div>
  <h3 style="margin:8px 0 4px">${h(p.name)}</h3><div class="small" style="color:var(--sky);overflow-wrap:anywhere">${h(p.url)}</div>
  <p class="small soft" style="margin:8px 0">${h(p.purpose)}</p>
  <div class="tiny muted">For: ${h(p.audience)}<br>Keyword: ${h(p.keyword || "—")}<br>${approvalSummary(p)}<br>Owner: ${h(p.owner)}</div>
  ${p.p5gate === "FAILED QA" ? `<div class="block" style="margin-top:8px">Failed QA in Phase 5 — see the page record</div>` : ""}
  ${!existing && (inf.missing.length || inf.conflicting.length) ? `<div class="small" style="margin-top:8px;color:var(--amber)">${inf.missing.length} missing · ${inf.conflicting.length} conflicting pieces of information</div>` : ""}
  <div class="row" style="margin-top:10px">${existing ? `<span class="chip">Existing page</span>` : g.ok ? `<span class="chip sky">Ready to generate</span>` : `<span class="chip pink">Generation blocked</span>`}</div>
  <div class="small soft" style="margin-top:8px"><b style="color:var(--ink)">Next:</b> ${h(p.next)}</div></div>`;
}

/* APPROVALS */
function approvalsView() {
  const qs = openQs(); const reqs = pageRequests(); const done = st.d.questions.filter((q) => !qs.includes(q));
  return `<div class="sec" style="margin-top:0"><h1>Approvals & questions</h1><button class="btn" data-act="addq" ${writable() ? "" : "disabled"}>Add a question</button></div>
  <p class="soft small" style="max-width:75ch">Every open question and approval, grouped by who must answer. An unanswered question never counts as approved: recording an approval needs the approver's name, the date and the decision.</p>
  ${S.TEAMS.map((team) => {
    const items = qs.filter((q) => q.team === team); const r = reqs.filter((x) => x.team === team);
    if (!items.length && !r.length) return "";
    return `<div class="sec"><h2>${h(team)}</h2><span class="chip amber">${items.length + r.length} open</span></div><div class="list">
    ${r.map((x) => `<div class="item"><div class="row sp"><b>${h(x.page.name)}: ${h(x.kind)} approval</b>${chipFor("Requested")}</div><div class="small soft" style="margin-top:6px">${x.kind === "opportunity" ? "Should this page exist?" : x.kind === "publishing" ? "Can this exact page go live?" : "Are the claims and information accurate?"} · Blocks: ${h(x.page.id)}</div><div class="row" style="margin-top:8px"><button class="btn ghost" data-act="openpage" data-id="${h(x.page.id)}">Open page to record</button></div></div>`).join("")}
    ${items.map(qCard).join("")}</div>`;
  }).join("")}
  ${done.length ? `<div class="sec"><h2>Answered</h2></div><div class="list">${done.map(qCard).join("")}</div>` : ""}`;
}
function qCard(q) {
  const open = st.open === "q:" + q.id;
  return `<details class="item" ${open ? "open" : ""} data-tog="q:${h(q.id)}"><summary><div class="row sp"><b>${h(q.id)} · ${h(q.question)}</b>${chipFor(q.status)}</div>
  <div class="row small" style="margin-top:6px"><span class="chip ${q.kind === "Conflict" ? "pink" : "sky"}">${h(q.kind)}</span><span class="muted">Answer from: ${h(q.who)} · Blocks: ${h(q.blocks)}</span></div></summary>
  ${open ? `<dl class="kv"><dt>Why it matters</dt><dd>${h(q.why)}</dd><dt>Exact information needed</dt><dd>${h(q.need)}</dd><dt>Date requested</dt><dd>${h(q.requested || "Not sent yet")}</dd>
  <dt>Response</dt><dd>${h(q.response || "None received")}</dd><dt>Evidence</dt><dd>${h(q.evidence)}</dd><dt>Decision made</dt><dd>${h(q.decision || "—")}</dd>
  <dt>Approved by · date</dt><dd>${h(q.approvedBy || "—")} · ${h(q.approvalDate || "—")}</dd><dt>Unblocks</dt><dd>${h(q.unblocks)}</dd><dt>Remaining dependency</dt><dd>${h(q.remaining)}</dd>
  <dt>Next action</dt><dd>${q.requested ? "Chase the answer" : "Send the question to " + h(q.who)}</dd></dl>
  <div class="row" style="margin-top:12px"><button class="btn ghost" data-act="qsent" data-id="${h(q.id)}" ${writable() ? "" : "disabled"}>Mark as sent</button><button class="btn" data-act="qanswer" data-id="${h(q.id)}" ${writable() ? "" : "disabled"}>Record response / decision</button></div>${historyFor(q.id)}` : ""}</details>`;
}

/* GOOGLE VISIBILITY */
function visView() {
  const rows = st.d.urls.slice(); const statuses = {};
  rows.forEach((u) => { const s = S.indexStatus(u); statuses[s] = (statuses[s] || 0) + 1; });
  const filt = st.f.vis; const list = rows.filter((u) => filt === "All" || S.indexStatus(u) === filt);
  const r = (st.meta && st.meta.refreshed) || {};
  return `<div class="sec" style="margin-top:0"><h1>Google visibility</h1><div class="row"><button class="btn ghost" data-act="gscimport" ${writable() ? "" : "disabled"}>Import a GSC export</button><button class="btn" data-act="addurl" ${writable() ? "" : "disabled"}>Add a URL</button></div></div>
  <p class="soft small" style="max-width:75ch">Google's indexing status only comes from Search Console: a manual URL Inspection or a dated export. Never from the sitemap or a site: search. Last indexation data: <b>${h(r.indexation || "none yet")}</b>.</p>
  <details class="item" style="margin:12px 0"><summary><b>How to inspect a URL in Search Console</b> <span class="muted small">(2 minutes)</span></summary>
  <ol class="small soft"><li>Open Search Console and pick the right property: ${h(DOMAINS().join(" or "))}.</li><li>Click <b>URL inspection</b> and paste the exact published URL.</li><li>Read the status at the top: “URL is on Google” or “URL is not on Google” and the reason.</li><li>Open <b>Page indexing</b>: note last crawl, Google-selected canonical, crawl allowed, indexing allowed.</li><li>Use <b>Test live URL</b> if you've just fixed something.</li><li>Come back here, open the URL and press <b>Record GSC result</b>.</li></ol>
  <p class="small soft"><b>Not indexed?</b> Check in order: returns HTTP 200 · crawl allowed by robots.txt · no noindex · canonical points to itself · in the submitted sitemap · linked from other pages · substantial, original content · not a near-duplicate · renders without errors. Fix first, then request indexing once. Never promise a date.</p></details>
  <div class="filters"><button data-act="fvis" data-f="All" aria-pressed="${filt === "All"}">All · ${rows.length}</button>${Object.entries(statuses).map(([s, n]) => `<button data-act="fvis" data-f="${h(s)}" aria-pressed="${filt === s}">${h(s)} · ${n}</button>`).join("")}</div>
  <div class="list">${list.map(urlCard).join("")}</div>
  <div class="sec"><h2>Google changes we track</h2><button class="btn ghost" data-act="addupdate" ${writable() ? "" : "disabled"}>Record a change</button></div>
  <p class="soft small" style="max-width:75ch">Only official sources. Documentation changes are not algorithm updates. We act only when a confirmed change maps to something on our site, never just because Google announced something.</p>
  <div class="list">${st.d.updates.slice().sort((a, b) => String(b.announced).localeCompare(String(a.announced))).map(updCard).join("")}</div>`;
}
function urlCard(u) {
  const open = st.open === "u:" + u.id; const l = S.latestIndex(u); const s = S.indexStatus(u);
  return `<details class="item" ${open ? "open" : ""} data-tog="u:${h(u.id)}"><summary><div class="row sp"><b style="overflow-wrap:anywhere">${h(u.url)}</b>${chipFor(s)}</div>
  <div class="row small muted" style="margin-top:6px"><span>Expected: ${h(u.expected)}</span><span>· Published: ${h(u.published)}</span><span>· HTTP: ${h(u.http)}</span><span>· Last checked: ${h(l ? l.date : "never")}</span></div>
  ${u.fix && u.fix !== "None" ? `<div class="small soft" style="margin-top:6px"><b style="color:var(--ink)">Fix:</b> ${h(u.fix)} <span class="muted">(${h(u.owner)})</span></div>` : ""}</summary>
  ${open ? `<dl class="kv"><dt>Page</dt><dd>${h(u.pageId)}</dd><dt>Expected indexing</dt><dd>${h(u.expected)}</dd><dt>Published</dt><dd>${h(u.published)}</dd><dt>HTTP status</dt><dd>${h(u.http)}</dd><dt>Canonical</dt><dd>${h(u.canonical)}</dd>
  <dt>Robots access</dt><dd>${h(u.robots)}</dd><dt>Meta robots</dt><dd>${h(u.meta)}</dd><dt>Sitemap</dt><dd>${h(u.sitemap)}</dd><dt>Internal links</dt><dd>${h(u.links)}</dd>
  <dt>GSC URL Inspection</dt><dd>${l ? `${h(l.status)} · ${h(l.source)} · ${h(l.date)}${l.lastCrawl ? " · last crawl " + h(l.lastCrawl) : ""}` : h(u.gscInspection)}</dd><dt>Reason not indexed</dt><dd>${h((l && l.reason) || u.reason)}</dd>
  <dt>Required fix</dt><dd>${h(u.fix)}</dd><dt>Owner</dt><dd>${h(u.owner)}</dd><dt>Evidence</dt><dd>${h(u.evidence)}</dd></dl>
  ${(u.inspections || []).length ? `<h3 style="margin-top:12px">Inspection history</h3><table><tr><th>Date</th><th>Status</th><th>Source</th><th>Recorded by</th></tr>${u.inspections.map((x) => `<tr><td>${h(x.date)}</td><td>${h(x.status)}</td><td>${h(x.source)}</td><td>${h(x.byName || st.names[x.by] || "Someone")}</td></tr>`).join("")}</table>` : ""}
  <div class="row" style="margin-top:12px"><button class="btn" data-act="idxresult" data-id="${h(u.id)}" ${writable() ? "" : "disabled"}>Record GSC result</button></div>${historyFor(u.id)}` : ""}</details>`;
}
function updCard(g) {
  return `<div class="item"><div class="row sp"><b>${h(g.title)}</b><span class="chip ${g.category === "Algorithm update" ? "amber" : "sky"}">${h(g.category)}</span></div>
  <div class="tiny muted" style="margin-top:4px">Announced ${h(g.announced)} · Rollout: ${h(g.rollout || "—")} · Completed: ${h(g.completed || "—")} · Status: ${h(g.status)} · Reviewed ${h(g.reviewed)}</div>
  <p class="small soft" style="margin:6px 0">${h(g.changed)}</p><div class="small"><b>Affects us:</b> ${h(g.affects)} · <b>Action:</b> ${h(g.action)} · <b>Impact evidence:</b> ${h(g.impact)}</div>
  ${/^https:\/\//.test(g.source) ? `<a class="tiny" href="${h(g.source)}" target="_blank" rel="noopener">${h(g.source)}</a>` : `<span class="tiny muted">${h(g.source)}</span>`}</div>`;
}

/* PERFORMANCE & KEYWORDS */
function perfView() {
  const perf = st.d.perf; const r = (st.meta && st.meta.refreshed) || {};
  const periods = [...new Set(perf.map((p) => p.periodEnd))].sort(); const last = periods[periods.length - 1];
  const cur = perf.filter((p) => p.periodEnd === last);
  const sum = (rows, k) => rows.reduce((n, x) => n + (Number(x[k]) || 0), 0);
  const gsc = cur.filter((x) => x.surface === "Google Search (GSC)" && !x.query);
  const ga = cur.filter((x) => x.surface === "Organic sessions (GA4)"); const conv = cur.filter((x) => x.surface === "Conversions (product analytics / CRM)");
  const clicks = sum(gsc, "clicks"), imp = sum(gsc, "impressions"); const c = S.ctr(clicks, imp);
  const kpi = (n, l, s) => `<div class="card stat"><span class="n">${n}</span><span class="l">${l}</span><span class="muted small">${s}</span></div>`;
  const byAud = (rows, k) => AUD().map((a) => sum(rows.filter((x) => x.audience === a), k));
  const ea = byAud(gsc, "clicks"), es = byAud(ga, "sessions"), ec = byAud(conv, "conversions");
  const countries = [...new Set(gsc.map((x) => x.country))];
  const queries = perf.filter((x) => x.query && x.periodEnd === last).sort((a, b) => (b.clicks || 0) - (a.clicks || 0)).slice(0, 15);
  const pagesPerf = perf.filter((x) => x.page && x.surface === "Google Search (GSC)" && x.periodEnd === last && !x.query);
  const decisions = new Map(st.d.kwdecisions.map((d) => [d.id, d]));
  const updates = st.d.kwdecisions.filter((d) => d.decision === "Approved" && d.action === "Update existing page");
  return `<div class="sec" style="margin-top:0"><h1>Performance & keywords</h1><div class="row"><button class="btn ghost" data-act="gscq" ${writable() ? "" : "disabled"}>Import Search Console CSV</button><button class="btn" data-act="addperf" ${writable() ? "" : "disabled"}>Add a monthly record</button></div></div>
  <p class="soft small">Data sources · Search Console: <b>${h(r.searchConsole || "not connected — no data")}</b> · GA4: <b>${h(r.ga4 || "not connected — no data")}</b> · Conversions: <b>${h(r.conversions || "no data")}</b> · Keywords: <b>${h(r.keywords || "—")}</b>. Search Console and GA4 numbers are never added together.</p>
  ${perf.length ? `<h2 style="margin:18px 0 10px">Latest period: ${h(last)}</h2><div class="grid g4">${kpi(clicks.toLocaleString(), "Organic clicks (GSC)", `${imp.toLocaleString()} impressions`)}${kpi(c == null ? "—" : (c * 100).toFixed(1) + "%", "CTR (GSC)", "clicks ÷ impressions")}${kpi(sum(ga, "sessions").toLocaleString(), "Organic sessions (GA4)", `${sum(ga, "engaged").toLocaleString()} engaged`)}${kpi(sum(conv, "conversions").toLocaleString(), "Conversions", "demos, sign-ups, leads")}</div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>${h(AUD().join(" vs "))}</h3><table><tr><th></th><th class="num">GSC clicks</th><th class="num">GA4 sessions</th><th class="num">Conversions</th></tr><tr><td>${h(AUD()[0])}</td><td class="num">${ea[0]}</td><td class="num">${es[0]}</td><td class="num">${ec[0]}</td></tr><tr><td>${h(AUD()[1] || "")}</td><td class="num">${ea[1]}</td><td class="num">${es[1]}</td><td class="num">${ec[1]}</td></tr></table></div>
    <div class="card"><h3>By country (GSC)</h3><table><tr><th>Country</th><th class="num">Clicks</th><th class="num">Impressions</th><th class="num">CTR</th></tr>${countries.map((k) => { const rr = gsc.filter((x) => x.country === k); const cl = sum(rr, "clicks"), im = sum(rr, "impressions"); const cc = S.ctr(cl, im); return `<tr><td>${h(k || "—")}</td><td class="num">${cl}</td><td class="num">${im}</td><td class="num">${cc == null ? "—" : (cc * 100).toFixed(1) + "%"}</td></tr>`; }).join("")}</table></div></div>
    ${queries.length ? `<div class="card" style="margin-top:14px"><h3>Top search queries</h3><div class="scroll"><table class="stack"><thead><tr><th>Query</th><th class="num">Clicks</th><th class="num">Impressions</th><th class="num">CTR</th><th class="num">Position</th></tr></thead><tbody>${queries.map((q) => `<tr><td>${h(q.query)}</td><td class="num">${h(q.clicks)}</td><td class="num">${h(q.impressions)}</td><td class="num">${q.impressions ? ((q.clicks / q.impressions) * 100).toFixed(1) + "%" : "—"}</td><td class="num">${h(q.position ?? "—")}</td></tr>`).join("")}</tbody></table></div></div>` : ""}
    ${pagesPerf.length ? `<div class="card" style="margin-top:14px"><h3>Page performance</h3><table class="stack"><thead><tr><th>Page</th><th class="num">Clicks</th><th class="num">Impressions</th></tr></thead><tbody>${pagesPerf.map((p) => `<tr><td>${h(p.page)}</td><td class="num">${h(p.clicks)}</td><td class="num">${h(p.impressions)}</td></tr>`).join("")}</tbody></table></div>` : ""}`
  : `<div class="card" style="margin-top:12px"><h3>No performance data yet</h3><p class="soft small" style="margin:6px 0 0">Search Console and GA4 access haven't been granted, so there are no numbers to show. Nothing has been estimated. When access exists, add a monthly record or import a Search Console CSV (Queries or Pages export).</p></div>`}
  <div class="sec"><h2>Keyword batches</h2><button class="btn ghost" data-act="addbatch" ${writable() ? "" : "disabled"}>Add a keyword batch</button></div>
  <p class="soft small" style="max-width:75ch">Batch B001 is the original Phase 2 research and is locked. Approve or reject opportunities and assign them to an existing page or a new page idea. Group same-intent phrases: never one page per keyword.</p>
  <div class="grid g3">${st.d.batches.slice().sort((a, b) => a.id.localeCompare(b.id)).map((b) => { const open = b.rows.filter((k) => !decisions.has(`${b.id}~${k.id}`) && /New|Mapped – primary|Parked/.test(k.status)).length; return `<div class="card click" data-act="openbatch" data-id="${h(b.id)}"><div class="row sp"><b>${h(b.id)}</b>${b.locked ? `<span class="chip">Historical · locked</span>` : `<span class="chip sky">${h(b.source)}</span>`}</div><p class="small soft" style="margin:6px 0">${h(b.type)} · ${h(b.date)} · ${b.rows.length} keywords</p><div class="tiny muted">${open} awaiting a decision</div></div>`; }).join("")}</div>
  ${st.f.batch ? batchTable(st.d.batches.find((b) => b.id === st.f.batch), decisions) : ""}
  <div class="sec"><h2>Existing pages that need updating</h2></div>
  <div class="card">${updates.length ? updates.map((d) => `<div class="row sp small"><span>“${h(d.keyword)}” → ${h(d.page)}</span><span class="muted">${h(d.by ? st.names[d.by] || "Someone" : "")} ${h((d.at || "").slice(0, 10))}</span></div>`).join("") : `<p class="soft small" style="margin:0">None yet. Approved keyword opportunities assigned to an existing page appear here.</p>`}</div>
  <div class="sec"><h2>Routines</h2></div><div class="list">${st.d.routines.map((r) => `<div class="item"><div class="row sp"><b>${h(r.name)}</b><span class="chip">${h(r.cadence)}</span></div><p class="small soft" style="margin:6px 0">${h(r.how)}</p><div class="row sp"><span class="tiny muted">Last done: ${h(r.lastDone || "never")}${r.lastBy ? " · " + h(r.lastBy) : ""}${r.blockedBy ? " · " + h(r.blockedBy) : ""}</span><button class="btn ghost" data-act="routine" data-id="${h(r.id)}" ${writable() ? "" : "disabled"}>Mark done today</button></div></div>`).join("")}</div>`;
}
function batchTable(b, decisions) {
  if (!b) return "";
  const f = st.f.kwf; const q = (st.f.kq || "").toLowerCase();
  const rows = b.rows.filter((k) => { const d = decisions.get(`${b.id}~${k.id}`); const isOpen = !d && /New|Mapped – primary|Parked/.test(k.status);
    return (f === "All" || (f === "Open" && isOpen) || (f === "Decided" && d) || (f === "Excluded" && k.status === "Excluded")) && (!q || (k.keyword + k.cluster).toLowerCase().includes(q)); });
  return `<div class="card" style="margin-top:14px"><div class="row sp"><h3>${h(b.id)} · ${h(b.type)}</h3><button class="tbtn" data-act="closebatch">Close</button></div><p class="small soft">${h(b.note || "")}</p>
  <div class="row"><div class="filters" style="margin:6px 0">${["Open", "Decided", "Excluded", "All"].map((x) => `<button data-act="fkw" data-f="${x}" aria-pressed="${x === f}">${x}</button>`).join("")}</div><input id="kq" placeholder="Search keywords" value="${h(st.f.kq || "")}" style="max-width:260px"></div>
  <div class="scroll"><table class="stack"><thead><tr><th>Keyword</th><th>Country</th><th class="num">Volume</th><th class="num">KD</th><th>Cluster</th><th>Mapped to</th><th>Status</th><th>Decision</th></tr></thead><tbody>
  ${rows.slice(0, 150).map((k) => { const d = decisions.get(`${b.id}~${k.id}`); return `<tr><td>${h(k.keyword)}</td><td>${h(k.country)}</td><td class="num">${h(k.volume)}</td><td class="num">${h(k.difficulty)}</td><td>${h(k.cluster)}</td><td>${h(k.page)}</td><td>${h(k.status)}</td><td>${d ? `${chipFor(d.decision)} ${h(d.page || d.reason || "")}` : `<button class="tbtn" data-act="kwdecide" data-b="${h(b.id)}" data-id="${h(k.id)}" ${writable() ? "" : "disabled"}>Decide</button>`}</td></tr>`; }).join("")}
  </tbody></table></div></div>`;
}

/* ---------------- page detail panel ---------------- */
function renderLayer() {
  const L = $("#layer"); const keep = L.querySelector(".panel")?.scrollTop || 0;
  renderLayerInner(L);
  const pn = L.querySelector(".panel"); if (pn && keep) pn.scrollTop = keep;
}
function renderLayerInner(L) {
  if (st.drawer === "history") L.innerHTML = panel("Change history", historyPanel());
  else if (st.drawer === "data") L.innerHTML = panel("Data & access", dataPanel());
  else if (st.open && st.open.startsWith("p:")) { const p = byId("pages", st.open.slice(2)); L.innerHTML = p ? panel(p.name, pageDetail(p)) : ""; }
  else if (!$(".modalwrap")) L.innerHTML = "";
}
const panel = (t, body) => `<div class="overlay" data-act="closepanel"><div class="panel" data-stop="1"><div class="row sp" style="margin-bottom:12px"><h2>${h(t)}</h2><button class="tbtn" data-act="closepanel">Close</button></div>${body}</div></div>`;
function pageDetail(p) {
  const i = S.STAGES.indexOf(p.stage); const g = gateOf(p); const existing = p.origin === "Existing live page"; const a = p.approvals || {};
  const url = urlForPage(p); const W = writable() ? "" : "disabled";
  const apRow = (k, label, q) => { const x = a[k] || {}; return `<div class="row sp item"><div><b>${label}</b><div class="tiny muted">${q}</div>${x.by ? `<div class="tiny soft">${h(x.by)} · ${h(x.date)}</div>` : ""}${x.note ? `<div class="tiny muted">${h(x.note)}</div>` : ""}</div><div class="row">${chipFor(x.status)}<button class="tbtn" data-act="approve" data-id="${h(p.id)}" data-k="${k}" ${W}>Record</button></div></div>`; };
  const o = p.originality || {};
  return `<div class="row small muted">${h(p.id)} · <span style="color:var(--sky)">${h(p.url)}</span> · ${h(p.origin)}</div>
  <div class="channel">${S.STAGES.map((s, k) => `<div class="buoy ${k < i ? "done" : k === i ? "now" : ""}"><i></i>${h(s)}</div>`).join("")}</div>
  <div class="row" style="margin:6px 0 14px"><label for="stagesel" style="margin:0">Move to stage</label><select id="stagesel" data-id="${h(p.id)}" style="width:auto" ${W}>${S.STAGES.map((s) => `<option ${s === p.stage ? "selected" : ""}>${h(s)}</option>`).join("")}</select></div>
  <dl class="kv"><dt>Purpose</dt><dd>${h(p.purpose)}</dd><dt>Audience</dt><dd>${h(p.audience)}</dd><dt>Market</dt><dd>${h(p.market)}</dd><dt>Target keyword</dt><dd>${h(p.keyword)} <span class="muted">(${h(p.intent)})</span></dd>
  <dt>Owner</dt><dd>${h(p.owner)} <button class="tbtn" data-act="pageowner" data-id="${h(p.id)}" ${W}>Change</button></dd><dt>Next action</dt><dd>${h(p.next)}</dd><dt>Blocker</dt><dd class="${p.blocker && p.blocker !== "—" ? "block" : ""}" style="${p.blocker && p.blocker !== "—" ? "" : ""}">${h(p.blocker || "—")}</dd>
  <dt>Recorded status</dt><dd>Phase 4: ${h(p.p4status)} · Phase 5 gate: ${h(p.p5gate)}</dd></dl>
  ${existing ? "" : `<h3 style="margin:18px 0 8px">Generation gate</h3><div class="gate ${g.ok ? "open" : ""}"><b>${g.ok ? "Open: a draft can be generated for review." : "BLOCKED — do not generate full content"}</b>${g.ok ? "" : `<ul>${g.reasons.map((r) => `<li>${h(r)}</li>`).join("")}</ul>`}
    <div class="row" style="margin-top:10px"><button class="btn" data-act="generate" data-id="${h(p.id)}" ${g.ok && writable() ? "" : "disabled"}>Generate draft</button><span class="tiny muted">${st.sample ? "Uses Claude with only the information recorded here." : "Draft generation needs Claude access in this view."}</span></div>
    <p class="tiny muted" style="margin:8px 0 0">While blocked you may prepare a research summary or outline, never a finished page with invented facts.</p></div>`}
  <h3 style="margin:18px 0 8px">Three approvals</h3>
  <div class="list">${apRow("opportunity", "1. Opportunity approval", "Should this page exist?")}${apRow("brief", "Content brief approval", "Is the brief right?")}
  <div class="tiny muted" style="margin-top:4px">2. Content approval: are the claims and information accurate?</div>${apRow("product", "Product", "Product facts")}${apRow("legal", "Legal", "Consent, privacy, claims")}${apRow("founder", "Founder", "Company facts and positioning")}${apRow("seo", "SEO", "Intent, metadata, links")}
  ${apRow("publishing", "3. Publishing approval", "Can this exact page go live?")}</div>
  ${existing ? "" : `<h3 style="margin:18px 0 8px">Information needed (${p.info.length})</h3><div class="list">${p.info.map((it, k) => `<div class="item"><div class="row sp"><b>${h(it.field)}</b>${chipFor(it.state)}</div>
    <div class="tiny muted">${it.required ? "Required" : "Optional"} · approve: ${h(it.approver || "—")}${it.highRisk ? " (high-risk)" : ""}${it.decision ? " · waits on " + h(it.decision) : ""}${it.from ? " · ask " + h(it.from) : ""}</div>
    ${it.value ? `<div class="small soft" style="margin-top:4px">${h(it.value)}</div>` : ""}${it.note ? `<div class="tiny muted" style="margin-top:4px">${h(it.note)}</div>` : ""}${it.source ? `<div class="tiny muted">Source: ${h(it.source)}</div>` : ""}${it.approvedBy ? `<div class="tiny soft">Approved by ${h(it.approvedBy)} · ${h(it.approvedOn)}</div>` : ""}
    <div style="margin-top:6px"><button class="tbtn" data-act="info" data-id="${h(p.id)}" data-k="${k}" ${W}>Update</button></div></div>`).join("")}</div>
    <button class="btn ghost" style="margin-top:8px" data-act="addinfo" data-id="${h(p.id)}" ${W}>Add required information</button>
    <h3 style="margin:18px 0 8px">Originality & quality</h3><div class="card small"><dl class="kv" style="margin:0"><dt>Human author / expert</dt><dd>${h(o.author || "Not named")}</dd><dt>Original contribution</dt><dd>${h(o.type || "None identified yet")}</dd><dt>Insight</dt><dd>${h(o.insight || o.insightNote || "—")}</dd><dt>Sources</dt><dd>${h(o.sources || "—")}</dd><dt>Facts independently checked</dt><dd>${h(o.factsChecked || "No")}</dd><dt>Claims needing approval</dt><dd>${h(o.claimsNeedingApproval || "—")}</dd><dt>Duplicate / unsupported-claim risk</dt><dd>${h(o.dupRisk || "—")} / ${h(o.claimRisk || "—")}</dd><dt>Final human reviewer</dt><dd>${h(o.reviewer || "—")} ${h(o.reviewDate || "")}</dd><dt>AI contribution</dt><dd>${h(o.ai || "—")}</dd></dl>
    <button class="tbtn" style="margin-top:10px" data-act="orig" data-id="${h(p.id)}" ${W}>Update originality record</button>
    <p class="tiny muted" style="margin:10px 0 0">Every page needs original company knowledge or evidence, credible sources, human fact-checking of claims, titles, descriptions, structured data and image text, a named author and reviewer, and product/legal approval where required. No unsupported claims, no competitor paraphrasing, no generic AI filler. AI may research, structure and draft; it doesn't replace company knowledge or human judgement.</p></div>`}
  ${p.draft && p.draft.text ? `<h3 style="margin:18px 0 8px">Draft for review</h3><p class="tiny muted">AI-assisted draft generated ${h(p.draft.at.slice(0, 16).replace("T", " "))} from the recorded information only. Needs factual, product, legal, SEO and publishing approval.</p><pre class="draft">${h(p.draft.text)}</pre><button class="tbtn" data-act="copydraft" data-id="${h(p.id)}">Copy draft</button>` : ""}
  <h3 style="margin:18px 0 8px">Technical QA, publishing and live check</h3><div class="card small"><dl class="kv" style="margin:0"><dt>Technical QA</dt><dd>${h(p.techQA?.status)} ${p.techQA?.by ? "· " + h(p.techQA.by) + " " + h(p.techQA.date) : ""}</dd><dt>Staging</dt><dd>${h(p.staging)}</dd>
  <dt>Live URL</dt><dd>${p.publication?.liveUrl ? h(p.publication.liveUrl) : "Not published"}</dd><dt>Published on</dt><dd>${h(p.publication?.date || "—")}</dd><dt>Live page verified</dt><dd>${h(p.publication?.verifiedOn || "—")} ${h(p.publication?.verifiedBy || "")} ${h(p.publication?.httpStatus || "")}</dd>
  <dt>Indexation</dt><dd>${url ? chipFor(S.indexStatus(url)) : h(p.indexation)}</dd></dl>
  <div class="row" style="margin-top:10px"><button class="tbtn" data-act="techqa" data-id="${h(p.id)}" ${W}>Record technical QA</button><button class="tbtn" data-act="publish" data-id="${h(p.id)}" ${W}>Record publishing &amp; live check</button></div></div>
  ${p.checklist ? `<details class="item" style="margin-top:14px"><summary><b>Release checklist</b> <span class="muted small">${p.checklist.filter((c) => c.status === "Done").length} of ${p.checklist.length} done</span></summary><div class="list" style="margin-top:10px">${p.checklist.map((c, k) => `<div class="row sp small"><span>${h(c.n)}. ${h(c.step)}${c.evidence ? `<br><span class="tiny muted">${h(c.evidence)}</span>` : ""}</span><span class="row">${chipFor(c.status)}<button class="tbtn" data-act="step" data-id="${h(p.id)}" data-k="${k}" ${W}>Update</button></span></div>`).join("")}</div></details>`
    : existing ? "" : `<button class="tbtn" style="margin-top:14px" data-act="mkchecklist" data-id="${h(p.id)}" ${W}>Start the ${((st.meta && st.meta.checklist) || (st.d.pages.find((x) => x.checklist) || {}).checklist || []).length}-step release checklist</button>`}
  <details class="item" style="margin-top:14px"><summary><b>Full record</b></summary><dl class="kv">${[["Template", p.template], ["Objective", p.objective], ["Search objective", p.searchObjective], ["Cluster", p.cluster], ["Keyword source", p.kwSource], ["Volume", p.volume], ["Difficulty", p.difficulty], ["SERP research", p.serp], ["Overlap risk", p.overlap], ["Original value required", p.originalRequired], ["Required information", p.infoRequired], ["Information owner", p.infoOwner], ["Depends on decisions", (p.deps || []).join(", ")], ["Generation status", p.generationStatus], ["Draft location", p.draftLocation], ["Content review", p.reviewStatus], ["Last performance review", p.lastPerf]].map(([k, v]) => `<dt>${h(k)}</dt><dd>${h(v || "—")}</dd>`).join("")}</dl></details>
  ${historyFor(p.id)}`;
}
function historyPanel() {
  const hs = st.d.history.slice().sort((a, b) => b.at.localeCompare(a.at)).slice(0, 300);
  return `<p class="soft small">Every change made in the Control Centre: who, when, what. ${hs.length} entries shown.</p><div class="scroll"><table class="stack"><thead><tr><th>When</th><th>Who</th><th>Record</th><th>Change</th></tr></thead><tbody>${hs.map((x) => `<tr><td style="white-space:nowrap">${h(x.at.slice(0, 16).replace("T", " "))}</td><td>${h(who(x))}</td><td>${h(x.recId)} <span class="muted">${h(x.entity)}</span></td><td>${h(x.field)}: ${x.from ? h(x.from) + " → " : ""}${h(x.to)}${x.note ? `<br><span class="tiny muted">${h(x.note)}</span>` : ""}</td></tr>`).join("")}</tbody></table></div>`;
}
function dataPanel() {
  const r = (st.meta && st.meta.refreshed) || {};
  return `<div class="card small"><b>Storage:</b> ${st.mode === "shared" ? "Shared — everyone with access to this artifact sees the same records. Changes are recorded with who made them." : "Read-only snapshot (shared storage unavailable here)."}<br><b>Source:</b> ${h(st.meta?.source || "—")}${st.meta?.importedAt ? ` · loaded ${h(st.meta.importedAt.slice(0, 10))}` : ""}</div>
  <h3 style="margin:18px 0 8px">Last refreshed</h3><table><tr><th>Source</th><th>Last data</th></tr>${[["Search Console", r.searchConsole], ["Indexation (GSC)", r.indexation], ["GA4", r.ga4], ["Conversions", r.conversions], ["Keywords", r.keywords], ["Google changes", r.googleUpdates]].map(([k, v]) => `<tr><td>${k}</td><td>${h(v || "No data yet")}</td></tr>`).join("")}</table>
  <h3 style="margin:18px 0 8px">Access we need</h3><p class="tiny muted">A tracking ID on the website doesn't mean we have access. Never paste passwords, tokens or API keys here.</p><div class="list">${st.d.access.map((a) => `<details class="item"><summary><div class="row sp"><b>${h(a.tool)}</b>${chipFor(a.access)}</div><div class="tiny muted">${h(a.property)} · ask ${h(a.requestFrom || a.owner)} · ${h(a.connection)}</div></summary><dl class="kv"><dt>Purpose</dt><dd>${h(a.purpose)}</dd><dt>Permission</dt><dd>${h(a.permission)} — ${h(a.why)}</dd><dt>How to set up</dt><dd>${h(a.setup)}</dd><dt>Verification</dt><dd>${h(a.verification)}</dd><dt>Last tested</dt><dd>${h(a.tested || "—")}</dd><dt>Next action</dt><dd>${h(a.next)}</dd><dt>Security</dt><dd>${h(a.security)}</dd></dl><button class="tbtn" style="margin-top:8px" data-act="access" data-id="${h(a.id)}" ${writable() ? "" : "disabled"}>Update access status</button></details>`).join("")}</div>
  <h3 style="margin:18px 0 8px">Integrations (not yet)</h3><p class="small soft">Search Console, GA4, Tag Manager and keyword tools are not connected. Use the CSV imports on Google visibility and Performance &amp; keywords until a connection is approved. Nothing here requests account permissions.</p>
  <h3 style="margin:18px 0 8px">Backup</h3><div class="row"><button class="btn ghost" data-act="export">Export backup (JSON)</button>${st.mode === "shared" ? `<label class="btn ghost" style="margin:0;display:inline-flex;align-items:center" ${writable() ? "" : "hidden"}>Restore from backup<input type="file" id="importfile" accept=".json,application/json" hidden></label>` : ""}</div><p class="tiny muted">Restore overwrites matching records in shared storage; use it only to recover.</p>`;
}

/* ---------------- modals ---------------- */
function modal(title, body, onSave, saveLabel = "Save") {
  const w = document.createElement("div"); w.className = "modalwrap";
  w.innerHTML = `<div class="modal" role="dialog" aria-modal="true"><h2 style="margin-bottom:8px">${h(title)}</h2><form>${body}<div class="err" id="merr"></div><div class="row" style="margin-top:16px"><button class="btn" type="submit">${h(saveLabel)}</button><button class="btn ghost" type="button" data-x="1">Cancel</button></div></form></div>`;
  document.body.appendChild(w);
  const f = w.querySelector("form"); const first = f.querySelector("input,select,textarea"); if (first) first.focus();
  w.addEventListener("click", (e) => { if (e.target === w || e.target.dataset.x) w.remove(); });
  f.addEventListener("submit", async (e) => {
    e.preventDefault(); const fd = Object.fromEntries(new FormData(f).entries());
    try { const errs = await onSave(fd, f); if (errs && errs.length) { w.querySelector("#merr").innerHTML = errs.map(h).join("<br>"); return; } w.remove(); render(); }
    catch (err) { w.querySelector("#merr").textContent = err.message === "readonly" ? why() : "Could not save: " + (err.message || err); }
  });
}
const sel = (name, opts, v) => `<select name="${name}">${opts.map((o) => `<option ${o === v ? "selected" : ""}>${h(o)}</option>`).join("")}</select>`;
const inp = (name, label, v = "", type = "text", ph = "") => `<label>${h(label)}</label><input name="${name}" type="${type}" value="${h(v)}" placeholder="${h(ph)}">`;
const area = (name, label, v = "") => `<label>${h(label)}</label><textarea name="${name}" rows="3">${h(v)}</textarea>`;

const A = {
  async setup() {
    const btn = $("[data-act=setup]"); if (btn) btn.disabled = true;
    try { const s = await (await fetch("workspace.json")).json(); await setupFromSnapshot(s, "Starting workspace (workspace.json)"); } catch (e) { if (btn) btn.disabled = false; }
  },
  taskstatus(id) {
    const t = byId("tasks", id);
    modal(`Update ${t.id}`, `<p class="small soft">${h(t.title)}</p><label>Status</label>${sel("status", S.TASK_STATES, t.status)}${inp("blocker", "What is blocking it (if blocked)", t.blocker)}${inp("next", "Next action", t.next)}${area("evidence", "Completion evidence or approval note (required for Completed / Approved)", t.completionEvidence)}${inp("due", "Due date (only if agreed)", t.due, "date")}`,
      async (fd) => {
        const errs = S.validateTaskChange(t, fd.status, fd.evidence); if (fd.status === "Blocked" && !fd.blocker.trim()) errs.push("Say what is blocking it.");
        if (errs.length) return errs;
        const next = { ...t, status: fd.status, blocker: fd.blocker, next: fd.next, completionEvidence: fd.evidence, due: fd.due, updated: today() };
        await put("tasks", next); await log("Task", t.id, "status", t.status, fd.status, fd.evidence || fd.blocker);
      });
  },
  tasknote(id) {
    const t = byId("tasks", id);
    modal("Add a note", area("text", "Note"), async (fd) => { if (!fd.text.trim()) return ["Write a note."]; await put("tasks", { ...t, notes: [...(t.notes || []), { at: nowIso(), by: st.uid || "", text: fd.text }] }); await log("Task", id, "note", "", fd.text.slice(0, 120)); });
  },
  approve(id, k) {
    const p = byId("pages", id); const a = (p.approvals || {})[k] || {};
    modal(`Record ${k} approval`, `<p class="small soft">${h(p.name)}</p><label>Status</label>${sel("status", S.APPROVAL_STATES, a.status)}${inp("by", "Approved / rejected by (name and role)", a.by)}${inp("date", "Date of decision", a.date, "date")}${area("note", "Note or evidence", a.note)}`,
      async (fd) => {
        const errs = S.validateApproval(fd); if (errs.length) return errs;
        if (k === "publishing" && fd.status === "Approved" && !S.contentApproval(p).ok) return ["Publishing approval can't be recorded until product, legal, founder and SEO content approvals are approved or not required."];
        if (k === "brief" && fd.status === "Approved" && !S.approved(p.approvals.opportunity)) return ["Approve the opportunity first."];
        await put("pages", { ...p, approvals: { ...p.approvals, [k]: { status: fd.status, by: fd.by, date: fd.date, note: fd.note, recordedBy: st.uid || "" } } });
        await log("Page", id, `${k} approval`, a.status, fd.status, `${fd.by} ${fd.date} ${fd.note}`.trim());
      });
  },
  info(id, k) {
    const p = byId("pages", id); const it = p.info[k];
    modal(`Information: ${it.field}`, `<label>State</label>${sel("state", ["Missing", "Conflicting", "Available (unapproved)", "Approved"], it.state)}${area("value", "Value (the actual fact or text)", it.value)}${inp("source", "Source / evidence (document, person, link)", it.source)}${inp("approvedBy", "Approved by (if approved)", it.approvedBy)}${inp("approvedOn", "Approval date", it.approvedOn, "date")}${inp("from", "Who provides it", it.from)}`,
      async (fd) => {
        const e = [];
        if (fd.state !== "Missing" && fd.state !== "Conflicting" && (!fd.value.trim() || !fd.source.trim())) e.push("Available or approved information needs the value and its source.");
        if (fd.state === "Approved" && (!fd.approvedBy.trim() || !fd.approvedOn)) e.push("Approved information needs who approved it and when.");
        if (e.length) return e;
        const info = p.info.slice(); info[k] = { ...it, ...fd };
        await put("pages", { ...p, info }); await log("Page", id, `info: ${it.field}`, it.state, fd.state, fd.source);
      });
  },
  addinfo(id) {
    const p = byId("pages", id);
    modal("Add required information", `${inp("field", "What information is needed")}${inp("from", "Who must provide it")}${inp("approver", "Who must approve it")}<label>Required?</label>${sel("required", ["Yes", "No"], "Yes")}`,
      async (fd) => { if (!fd.field.trim()) return ["Name the information."]; await put("pages", { ...p, info: [...p.info, { field: fd.field, from: fd.from, approver: fd.approver, required: fd.required === "Yes", state: "Missing", value: "", source: "", note: "", approvedBy: "", approvedOn: "" }] }); await log("Page", id, "info added", "", fd.field); });
  },
  orig(id) {
    const p = byId("pages", id); const o = p.originality || {};
    modal("Originality & quality record", `${inp("author", "Human author / subject-matter expert", o.author === "Not named" ? "" : o.author)}<label>Original contribution</label>${sel("type", ["None identified yet", "First-hand company knowledge", "Original research or data", "Expert interview", "Unique examples", "Actual product demonstration", "Documented company process", "Evidence-backed point of view"], o.type)}${area("insight", "What is original about this page (specific)", o.insight)}${inp("sources", "Primary and secondary sources", o.sources)}<label>Facts independently checked?</label>${sel("factsChecked", ["No", "Partly", "Yes"], o.factsChecked)}${inp("reviewer", "Final human reviewer", o.reviewer)}${inp("reviewDate", "Review date", o.reviewDate, "date")}${inp("ai", "How AI was used", o.ai)}`,
      async (fd) => { if (fd.type !== "None identified yet" && !fd.insight.trim()) return ["Describe the original contribution specifically."]; if (fd.factsChecked === "Yes" && (!fd.reviewer.trim() || !fd.reviewDate)) return ["Say who checked the facts and when."];
        await put("pages", { ...p, originality: { ...o, ...fd } }); await log("Page", id, "originality", o.type, fd.type); });
  },
  async generate(id) {
    const p = byId("pages", id); const g = gateOf(p);
    if (!g.ok) return toast("Generation is blocked: " + g.reasons[0]);
    if (!st.sample) return toast("Draft generation needs Claude access in this view; nothing was generated.");
    const facts = p.info.filter((i) => i.value && (i.state === "Approved" || i.state === "Available (unapproved)")).map((i) => `- ${i.field}: ${i.value} [source: ${i.source}${i.state === "Approved" ? "; approved by " + i.approvedBy : "; NOT YET APPROVED"}]`).join("\n");
    const brand = st.meta && st.meta.brand ? JSON.stringify(st.meta.brand) : "";
    const prompt = `You are drafting a web page for review. Use ONLY the facts listed below. Do not add any product capability, statistic, customer, testimonial, price, legal statement or claim that is not in the list. Where the page would need a fact that is missing, write [NEEDS: what is missing]. No generic filler, no superlatives, no claims about competitors, no keyword stuffing. Plain, specific English.\n\nPage: ${p.name}\nURL: ${p.url}\nTemplate: ${p.template}\nPurpose: ${p.purpose}\nAudience: ${p.audience}\nPrimary keyword: ${p.keyword} (intent: ${p.intent}); related cluster: ${p.cluster}\nOriginal contribution (must be central): ${p.originality?.type}: ${p.originality?.insight}\nApproved brief note: ${p.approvals?.brief?.note || ""}\nBrand facts: ${brand}\n\nFACTS:\n${facts}\n\nReturn: a suggested title tag (under 60 characters), a meta description (under 155 characters), an H1, then the page body in Markdown with H2 sections following the template, then a list called 'Claims needing approval' naming every factual statement and its source.`;
    const btn = $("[data-act=generate]"); if (btn) { btn.disabled = true; btn.textContent = "Generating…"; }
    try {
      const out = await st.sample(prompt, { modelTier: "default" });
      const draft = { text: out.text, at: nowIso(), by: st.uid || "", inputs: { facts: p.info.length, keyword: p.keyword } };
      await put("pages", { ...p, draft, stage: S.STAGES.indexOf(p.stage) < 5 ? "Draft" : p.stage, generationStatus: "Draft generated – under review", reviewStatus: "In progress" });
      await log("Page", id, "draft", "", "Draft generated for review", "AI-assisted; needs human review"); toast("Draft generated for review");
    } catch (e) { toast(e && e.code === "not_granted" ? "Claude access wasn't granted; nothing was generated." : "Draft generation failed: " + (e.message || e.code)); if (btn) { btn.disabled = false; btn.textContent = "Generate draft"; } }
  },
  techqa(id) {
    const p = byId("pages", id);
    modal("Record technical QA", `<label>Result</label>${sel("status", ["Not started", "In progress", "Passed", "Failed QA", "Blocked – technical access"], p.techQA?.status)}${inp("by", "Checked by", p.techQA?.by)}${inp("date", "Date", p.techQA?.date, "date")}${area("note", "Evidence (release gate output, staging checks)")}`,
      async (fd) => { if (fd.status === "Passed" && (!fd.by.trim() || !fd.date || !fd.note.trim())) return ["A pass needs who, when and the evidence."]; if (fd.status === "Passed" && !(p.draft && p.draft.text) && p.origin !== "Existing live page") return ["There is no draft to QA yet."];
        await put("pages", { ...p, techQA: fd }); await log("Page", id, "technical QA", p.techQA?.status, fd.status, fd.note); });
  },
  publish(id) {
    const p = byId("pages", id); const pub = p.publication || {};
    if (p.origin !== "Existing live page" && !S.approved(p.approvals.publishing)) return toast("Written publishing approval must be recorded before publishing.");
    modal("Record publishing & live check", `${inp("liveUrl", "Live URL (https://…)", pub.liveUrl)}${inp("date", "Publication date", pub.date, "date")}${inp("verifiedOn", "Date the live page was checked", pub.verifiedOn, "date")}${inp("httpStatus", "HTTP status seen", pub.httpStatus)}${inp("verifiedBy", "Checked by", pub.verifiedBy)}`,
      async (fd) => { const e = []; if (!/^https:\/\//.test(fd.liveUrl)) e.push("Enter the full https URL."); if (!fd.verifiedOn || !fd.verifiedBy.trim()) e.push("Record who checked the live page and when."); if (e.length) return e;
        const stage = p.origin === "Existing live page" ? p.stage : (S.STAGES.indexOf(p.stage) < 9 ? "Published" : p.stage);
        await put("pages", { ...p, publication: fd, stage }); await log("Page", id, "published", pub.liveUrl, fd.liveUrl, `verified ${fd.verifiedOn} by ${fd.verifiedBy}`);
        if (!st.d.urls.some((u) => u.url === fd.liveUrl)) await put("urls", { id: "U" + Date.now(), pageId: id, url: fd.liveUrl, expected: "index", published: "Yes", http: fd.httpStatus, robots: "", meta: "", canonical: "", sitemap: "", links: "", gscInspection: "Not done", googleStatus: "Not checked", reason: "", liveTest: "", fix: "", attention: "", owner: p.owner, evidence: "", inspections: [] });
      });
  },
  stage(id, to) {
    const p = byId("pages", id); const idx = S.STAGES.indexOf(to);
    const r = S.canMoveTo(p, idx, { questions: st.d.questions, url: urlForPage(p) });
    if (!r.ok) { modal("Can't move this page yet", `<ul class="small soft">${r.reasons.map((x) => `<li>${h(x)}</li>`).join("")}</ul>`, async () => [], "OK"); render(); return; }
    change("pages", p, "stage", to, "", "Page").then(render).catch(() => render());
  },
  step(id, k) {
    const p = byId("pages", id); const c = p.checklist[k];
    modal(`Step ${c.n}: ${c.step}`, `<label>Status</label>${sel("status", ["Not started", "In progress", "Done", "Failed", "Blocked", "Not applicable"], c.status)}${inp("evidence", "Evidence reference", c.evidence)}${inp("by", "Checked by", c.by)}${inp("date", "Date", c.date, "date")}`,
      async (fd) => { if (fd.status === "Done" && (!fd.evidence.trim() || !fd.by.trim() || !fd.date)) return ["Done needs evidence, who and when."];
        const pubApproval = p.checklist.find((x) => /written publishing approval/i.test(x.step));
        if (fd.status === "Done" && /^page published$/i.test(c.step) && pubApproval && pubApproval.status !== "Done") return [`Step ${pubApproval.n} (written publishing approval) must be done before publishing.`];
        const cl = p.checklist.slice(); cl[k] = { ...c, ...fd }; await put("pages", { ...p, checklist: cl }); await log("Page", id, `checklist ${c.n}`, c.status, fd.status, fd.evidence); });
  },
  async mkchecklist(id) {
    const p = byId("pages", id); const tmpl = (st.meta && st.meta.checklist) || (st.d.pages.find((x) => x.checklist) || {}).checklist || [];
    await change("pages", p, "checklist", tmpl.map((c) => ({ n: c.n, step: c.step, status: "Not started", evidence: "", by: "", date: "" })), "Checklist started", "Page");
  },
  pageowner(id) {
    const p = byId("pages", id);
    modal("Page owner", inp("owner", "Owner (name or role)", p.owner === "UNASSIGNED" ? "" : p.owner), async (fd) => { if (!fd.owner.trim()) return ["Name an owner."]; await change("pages", p, "owner", fd.owner, "", "Page"); });
  },
  addpage() {
    modal("Add a page idea", `${inp("name", "Page name")}${inp("url", "Proposed URL", "", "text", "/example")}${area("purpose", "Purpose: what job does this page do?")}${inp("audience", "Intended audience")}${inp("keyword", "Target keyword / cluster")}${inp("intent", "Search intent")}${inp("owner", "Owner")}`,
      async (fd) => { if (!fd.name.trim() || !fd.purpose.trim()) return ["A name and purpose are required."];
        const n = st.d.pages.filter((p) => /^N\d+/.test(p.id)).length + 1; const id = `N${String(n).padStart(2, "0")}`;
        const ap = (s) => ({ status: s, by: "", date: "", note: "" });
        await put("pages", { id, name: fd.name, url: fd.url, existingUrl: "", origin: "New proposed page", template: "", audience: fd.audience, market: "", purpose: fd.purpose, objective: "", searchObjective: "", keyword: fd.keyword, cluster: "", intent: fd.intent, kwSource: "Added in Control Centre", volume: "", difficulty: "", serp: "No", overlap: "Check against existing pages", originalRequired: "", infoRequired: "", infoOwner: "", owner: fd.owner || "UNASSIGNED", p4status: "not in Phase 3 architecture", p5gate: "Not a release candidate yet", stage: "Opportunity identified", deps: [], approvals: { opportunity: ap("Not requested"), brief: ap("Not requested"), product: ap("Not requested"), legal: ap("Not requested"), founder: ap("Not requested"), seo: ap("Not requested"), publishing: ap("Not requested") }, generationStatus: "Not started", draftLocation: "", reviewStatus: "Not started", techQA: { status: "Not started" }, staging: "Not started", publication: {}, indexation: "Not published", lastPerf: "", next: "Request opportunity approval", blocker: "Opportunity not approved", info: [], originality: { type: "None identified yet" }, checklist: null, draft: null, notes: [] });
        await log("Page", id, "created", "", fd.name); });
  },
  addq() {
    modal("Add a question", `${area("question", "Exact question")}${inp("why", "Why the answer is needed")}${inp("blocks", "Which page or task it blocks")}${inp("who", "Who must answer")}<label>Team</label>${sel("team", S.TEAMS, "Founder")}${inp("need", "What evidence or response is needed")}`,
      async (fd) => { if (!fd.question.trim() || !fd.who.trim()) return ["Write the question and who must answer."]; const id = "Q-" + String(st.d.questions.filter((q) => q.id.startsWith("Q-")).length + 1).padStart(2, "0") + "n";
        await put("questions", { id, ...fd, kind: "Question", requested: "", response: "", responseReceived: "No", evidence: "", decision: "", status: "Open – unanswered", approvedBy: "", approvalDate: "", unblocks: "", remaining: "" }); await log("Question", id, "created", "", fd.question.slice(0, 100)); });
  },
  qsent(id) {
    const q = byId("questions", id);
    modal("Mark as sent", inp("requested", "Date the question was sent", q.requested || today(), "date"), async (fd) => { if (!fd.requested) return ["Add the date."]; await change("questions", q, "requested", fd.requested, "", "Question"); });
  },
  qanswer(id) {
    const q = byId("questions", id);
    modal(`Response: ${q.id}`, `<p class="small soft">${h(q.question)}</p>${area("response", "Response received", q.response)}${inp("evidence", "Supporting evidence (document, email, meeting)", q.evidence)}${area("decision", "Decision made", q.decision)}<label>Status</label>${sel("status", ["Open – unanswered", "Answered – awaiting approval", "Approved", "Rejected", "Superseded"], q.status)}${inp("approvedBy", "Approved by", q.approvedBy)}${inp("approvalDate", "Approval date", q.approvalDate, "date")}`,
      async (fd) => { const e = S.validateQuestionDecision(fd); if (e.length) return e; await put("questions", { ...q, ...fd, responseReceived: fd.response ? "Yes" : q.responseReceived }); await log("Question", id, "status", q.status, fd.status, fd.decision || fd.response); });
  },
  idxresult(id) {
    const u = byId("urls", id);
    modal("Record a Search Console result", `<p class="small soft" style="overflow-wrap:anywhere">${h(u.url)}</p><label>Google's status (from Search Console)</label>${sel("status", S.INDEX_STATES, "Not checked")}<label>Source</label>${sel("source", S.INDEX_SOURCES, S.INDEX_SOURCES[0])}${inp("date", "Date checked / export date", today(), "date")}${inp("lastCrawl", "Last crawl date (from GSC)", "", "date")}${inp("canonical", "Google-selected canonical")}${inp("reason", "Reason given (if not indexed)")}${inp("liveTest", "Live URL test result")}${inp("evidence", "Evidence (screenshot or export file name)")}`,
      async (fd) => { const e = S.validateIndexResult(fd); if (e.length) return e; const rec = { ...fd, by: st.uid || "", at: nowIso() };
        await put("urls", { ...u, inspections: [...(u.inspections || []), rec], lastChecked: fd.date }); await log("URL", id, "GSC result", S.indexStatus(u), fd.status, `${fd.source} ${fd.date}`);
        if (st.meta) { try { await st.db.doc("meta/info").update({ refreshed: { ...(st.meta.refreshed || {}), indexation: `${fd.date} (manual)` } }); } catch {} } });
  },
  addurl() {
    modal("Add a URL", `${inp("url", "Exact URL (https://…)")}${inp("pageId", "Page ID (if any)")}<label>Expected</label>${sel("expected", ["index", "noindex", "Redirect (not indexed)", "Pending decision"], "index")}<label>Published?</label>${sel("published", ["Yes", "No", "Unknown"], "No")}${inp("owner", "Owner")}`,
      async (fd) => { if (!/^https:\/\//.test(fd.url)) return ["Enter the full https URL."]; const id = "U" + Date.now(); await put("urls", { id, ...fd, http: "Not checked", robots: "", meta: "", canonical: "", sitemap: "", links: "", gscInspection: "Not done", googleStatus: "Not checked", reason: "", liveTest: "", fix: "", attention: "", evidence: "", inspections: [] }); await log("URL", id, "created", "", fd.url); });
  },
  gscimport() {
    modal("Import a Search Console export", `<p class="small soft">Export from Search Console (Page indexing → a reason → Export, or URL lists) as CSV. Needs a URL column; optionally Status/Coverage and Last crawled. Only URLs already in the tracker are updated; others are listed.</p><label>File</label><input type="file" name="file" accept=".csv,text/csv">${inp("date", "Export date", today(), "date")}<label>Status for rows without a status column</label>${sel("status", S.INDEX_STATES, "Not indexed")}`,
      async (fd, form) => {
        const file = form.querySelector("input[type=file]").files[0]; if (!file) return ["Choose the CSV file."]; if (!fd.date) return ["Add the export date."];
        const rows = S.parseCsv(await file.text()); if (!rows.length) return ["The file has no rows."];
        const map = (s) => { const t = String(s || "").toLowerCase(); if (!t) return fd.status; if (/^indexed|submitted and indexed|url is on google/.test(t)) return "Indexed"; if (/crawled/.test(t)) return "Crawled, not indexed"; if (/discovered/.test(t)) return "Discovered, not indexed"; if (/noindex/.test(t)) return "Noindex detected"; if (/robots/.test(t)) return "Blocked by robots"; if (/canonical|duplicate/.test(t)) return "Canonical / duplicate issue"; if (/redirect|404|server|5xx|soft/.test(t)) return "HTTP / redirect issue"; if (/excluded/.test(t)) return "Excluded intentionally"; return fd.status; };
        let n = 0; const unknown = [];
        for (const r of rows) { const url = S.pick(r, ["url", "urls", "page", "top pages"]); const u = st.d.urls.find((x) => x.url === url); if (!u) { if (url) unknown.push(url); continue; }
          const rec = { status: map(S.pick(r, ["status", "coverage", "reason", "indexing state"])), source: S.INDEX_SOURCES[1], date: fd.date, lastCrawl: S.pick(r, ["last crawled", "last crawl"]), canonical: "", reason: S.pick(r, ["reason", "coverage"]), liveTest: "", evidence: file.name, by: st.uid || "", at: nowIso() };
          await put("urls", { ...u, inspections: [...(u.inspections || []), rec], lastChecked: fd.date }); n++; }
        await log("URL", "import", "GSC export", "", `${n} URLs from ${file.name}`, `${unknown.length} not in tracker`);
        try { await st.db.doc("meta/info").update({ refreshed: { ...(st.meta.refreshed || {}), indexation: `${fd.date} (GSC export)` } }); } catch {}
        toast(`${n} URLs updated${unknown.length ? `, ${unknown.length} not in tracker` : ""}`);
      }, "Import");
  },
  addupdate() {
    modal("Record a Google change", `${inp("title", "Title")}<label>Type</label>${sel("category", ["Algorithm update", "Documentation change", "Search feature", "Policy change", "Reporting tool"], "Documentation change")}${inp("announced", "Announcement date", today(), "date")}${inp("rollout", "Rollout date / status")}${inp("completed", "Completion date")}${inp("source", "Official source URL (status.search.google.com or developers.google.com)")}${area("changed", "What Google actually changed")}${inp("affects", "Does it affect our site? Why?")}${inp("action", "Action needed (or 'None')")}${inp("impact", "Evidence of impact (or 'No data')")}`,
      async (fd) => { if (!/^https:\/\/(status\.search\.google\.com|developers\.google\.com)/.test(fd.source)) return ["Use an official Google source URL."]; if (!fd.title.trim() || !fd.changed.trim()) return ["Add the title and what changed."];
        const id = "G-" + Date.now(); await put("updates", { id, ...fd, type: fd.category, status: fd.completed ? "Completed" : "Recorded", owner: "SEO lead", pages: "", reviewed: today() }); await log("Google change", id, "recorded", "", fd.title); });
  },
  addperf() {
    modal("Add a monthly record", `${inp("periodStart", "Period start", "", "date")}${inp("periodEnd", "Period end", "", "date")}<label>Data source</label>${sel("surface", ["Google Search (GSC)", "Google generative AI features (GSC report)", "Organic sessions (GA4)", "Third-party AI referrals (GA4)", "Conversions (product analytics / CRM)"], "Google Search (GSC)")}<label>Domain</label>${sel("domain", DOMAINS(), DOMAINS()[0])}<label>Audience</label>${sel("audience", [...AUD(), "Both"], AUD()[0])}${inp("country", "Country")}${inp("device", "Device (All / Mobile / Desktop)", "All")}${inp("page", "Page or keyword cluster (optional)")}${inp("clicks", "Clicks (GSC)", "", "number")}${inp("impressions", "Impressions (GSC)", "", "number")}${inp("position", "Average position (GSC)", "", "number")}${inp("sessions", "Organic sessions (GA4)", "", "number")}${inp("engaged", "Engaged sessions (GA4)", "", "number")}${inp("conversions", "Conversions (demos, sign-ups, leads)", "", "number")}${inp("comparison", "Comparison period")}${area("coverage", "Data coverage notes")}`,
      async (fd) => { if (!fd.periodStart || !fd.periodEnd) return ["Add the period."]; const gscS = /GSC/.test(fd.surface), ga = /GA4/.test(fd.surface);
        if (gscS && (fd.sessions || fd.engaged)) return ["GA4 numbers can't go on a Search Console record. Add a separate GA4 record."]; if (ga && (fd.clicks || fd.impressions)) return ["Search Console numbers can't go on a GA4 record."];
        const id = "M" + Date.now(); const rec = { id, ...fd }; ["clicks", "impressions", "position", "sessions", "engaged", "conversions"].forEach((k) => rec[k] = fd[k] === "" ? null : Number(fd[k]));
        await put("perf", rec); await log("Performance", id, "added", "", `${fd.surface} ${fd.periodEnd}`);
        const key = gscS ? "searchConsole" : ga ? "ga4" : "conversions"; try { await st.db.doc("meta/info").update({ refreshed: { ...(st.meta.refreshed || {}), [key]: `${fd.periodEnd} (manual record)` } }); } catch {} });
  },
  gscq() {
    modal("Import a Search Console Performance CSV", `<p class="small soft">Search Console → Performance → Export → CSV, then upload Queries.csv or Pages.csv.</p><label>File</label><input type="file" name="file" accept=".csv,text/csv">${inp("periodStart", "Period start", "", "date")}${inp("periodEnd", "Period end", "", "date")}<label>Domain</label>${sel("domain", DOMAINS(), DOMAINS()[0])}${inp("country", "Country filter used (or All)", "All")}<label>Audience</label>${sel("audience", [...AUD(), "Both"], "Both")}`,
      async (fd, form) => { const file = form.querySelector("input[type=file]").files[0]; if (!file || !fd.periodStart || !fd.periodEnd) return ["Choose the file and the period."];
        const rows = S.parseCsv(await file.text()); let n = 0;
        for (const r of rows.slice(0, 200)) { const q = S.pick(r, ["top queries", "query", "queries"]); const pg = S.pick(r, ["top pages", "page", "pages"]); if (!q && !pg) continue;
          await put("perf", { id: "M" + Date.now() + n, periodStart: fd.periodStart, periodEnd: fd.periodEnd, surface: "Google Search (GSC)", domain: fd.domain, country: fd.country, audience: fd.audience, device: "All", query: q, page: pg, clicks: S.num(S.pick(r, ["clicks"])), impressions: S.num(S.pick(r, ["impressions"])), position: S.num(S.pick(r, ["position"])), coverage: `Imported from ${file.name}` }); n++; }
        await log("Performance", "import", "GSC CSV", "", `${n} rows from ${file.name}`); try { await st.db.doc("meta/info").update({ refreshed: { ...(st.meta.refreshed || {}), searchConsole: `${fd.periodEnd} (CSV import)` } }); } catch {}
        toast(`${n} rows imported`); }, "Import");
  },
  addbatch() {
    modal("Add a keyword batch", `<label>Source</label>${sel("source", ["Search Console queries", "Ubersuggest / Ahrefs / Semrush", "Sales and customer questions", "Product updates"], "Search Console queries")}${inp("date", "Date", today(), "date")}${inp("markets", "Markets")}<label>Keywords</label><textarea name="rows" rows="6" placeholder="keyword, country, volume, difficulty, intent — one per line (or paste a CSV with a header)"></textarea>`,
      async (fd) => { const lines = fd.rows.trim(); if (!lines) return ["Add at least one keyword."];
        let rows = /keyword/i.test(lines.split("\n")[0]) ? S.parseCsv(lines).map((r) => ({ keyword: S.pick(r, ["keyword", "query", "top queries"]), country: S.pick(r, ["country", "market"]), volume: S.pick(r, ["volume", "search volume", "impressions"]), difficulty: S.pick(r, ["difficulty", "kd", "sd"]), intent: S.pick(r, ["intent"]) }))
          : lines.split("\n").map((l) => { const [keyword, country, volume, difficulty, intent] = l.split(",").map((x) => (x || "").trim()); return { keyword, country, volume, difficulty, intent }; });
        rows = rows.filter((r) => r.keyword).map((r, i) => ({ id: `K${i + 1}`, ...r, cluster: "", page: "", status: "New – not reviewed", source: fd.source, date: fd.date }));
        const id = "B" + String(st.d.batches.length + 1).padStart(3, "0") + "-" + fd.date;
        await put("batches", { id, type: fd.source, source: fd.source, date: fd.date, markets: fd.markets, locked: false, rows, note: "" }); await log("Keyword batch", id, "added", "", `${rows.length} keywords`); st.f.batch = id; });
  },
  kwdecide(b, kid) {
    const batch = st.d.batches.find((x) => x.id === b); const k = batch.rows.find((r) => r.id === kid);
    const pages = st.d.pages.map((p) => `${p.id} · ${p.name}`);
    modal(`Decide: “${k.keyword}”`, `<p class="small soft">${h(k.country)} · volume ${h(k.volume)} · ${h(k.intent)} · cluster ${h(k.cluster || "—")}. Group same-intent phrases; most opportunities belong on an existing page.</p><label>Decision</label>${sel("decision", ["Approved", "Rejected"], "Approved")}<label>Action</label>${sel("action", ["Update existing page", "Supports a new page idea", "No page (monitor only)"], "Update existing page")}<label>Assign to page</label>${sel("page", ["—", ...pages], k.page ? pages.find((p) => p.startsWith(k.page + " ")) : "—")}${inp("reason", "Reason")}`,
      async (fd) => { if (fd.decision === "Approved" && fd.action !== "No page (monitor only)" && fd.page === "—") return ["Assign it to a page (or add a page idea first on Content pages)."]; if (fd.decision === "Rejected" && !fd.reason.trim()) return ["Give a reason for rejecting it."];
        const id = `${b}~${kid}`; await put("kwdecisions", { id, batch: b, kw: kid, keyword: k.keyword, decision: fd.decision, action: fd.action, page: fd.page === "—" ? "" : fd.page, reason: fd.reason, at: nowIso(), by: st.uid || "" }); await log("Keyword", id, "decision", "", `${fd.decision}: ${fd.page !== "—" ? fd.page : fd.reason}`); });
  },
  async routine(id) { const r = byId("routines", id); await put("routines", { ...r, lastDone: today(), lastBy: "Recorded in Control Centre", lastById: st.uid || "" }); await log("Routine", id, "done", r.lastDone, today()); toast("Recorded"); },
  access(id) {
    const a = byId("access", id);
    modal(`Access: ${a.tool}`, `<p class="small soft">${h(a.property)}</p><label>Access status</label>${sel("access", ["Not requested", "Requested", "Granted", "Denied", "Not needed", "Unknown"], a.access)}<label>Connection</label>${sel("connection", ["Not connected", "Connected", "Connected – limited", "Broken", "Not applicable"], a.connection)}${inp("tested", "Last tested", a.tested, "date")}${inp("verification", "Verification result", a.verification)}${inp("next", "Next action", a.next)}<p class="tiny muted">Never paste passwords, tokens or keys.</p>`,
      async (fd) => { if (/password|token|secret|api[_ ]?key/i.test(fd.verification + fd.next)) return ["Don't store credentials here."]; if (fd.access === "Granted" && !fd.tested) return ["Record the date access was tested."]; await put("access", { ...a, ...fd }); await log("Access", id, "access", a.access, fd.access, fd.verification); });
  },
  async export() {
    const data = exportData(); const name = `seo-control-centre-backup-${today()}.json`;
    if (st.downloads) { try { await st.downloads.save({ filename: name, data }); toast("Backup saved"); return; } catch (e) { if (e && e.code === "declined") return; } }
    try { await navigator.clipboard.writeText(data); toast("Backup copied to clipboard"); } catch { toast("Download unavailable here; open the artifact in Claude to export."); }
  },
};

/* ---------------- events ---------------- */
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act],[data-go]");
  if (e.target.closest("[data-stop]") && !e.target.closest("[data-act]")) return;
  if (!el) return;
  if (el.dataset.go) { if (el.dataset.f) st.f.tasks = el.dataset.f; location.hash = el.dataset.go; return; }
  const act = el.dataset.act, id = el.dataset.id, k = el.dataset.k;
  if (act === "closepanel") { if (e.target === el || el.tagName === "BUTTON") { st.open = null; st.drawer = null; $("#layer").innerHTML = ""; render(); } return; }
  if (act === "drawer") { st.drawer = k; st.open = null; renderLayer(); return; }
  if (act === "ftask") { st.f.tasks = el.dataset.f; return render(); }
  if (act === "fpage") { st.f.pages = el.dataset.f; return render(); }
  if (act === "fvis") { st.f.vis = el.dataset.f; return render(); }
  if (act === "fkw") { st.f.kwf = el.dataset.f; return render(); }
  if (act === "openbatch") { st.f.batch = id; return render(); }
  if (act === "closebatch") { st.f.batch = null; return render(); }
  if (act === "opentask") { st.f.tasks = S.taskBucket(byId("tasks", id), st.me); st.open = "t:" + id; location.hash = "tasks"; render(); setTimeout(() => document.querySelector(`[data-tog="t:${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center" }), 50); return; }
  if (act === "openpage") { e.preventDefault(); st.open = "p:" + id; st.drawer = null; renderLayer(); return; }
  if (act === "openurl") { st.open = "u:" + id; location.hash = "visibility"; render(); return; }
  if (act === "copydraft") { const p = byId("pages", id); navigator.clipboard.writeText(p.draft.text).then(() => toast("Copied"), () => toast("Copy not allowed here")); return; }
  if (act === "kwdecide") return A.kwdecide(el.dataset.b, id);
  if (A[act]) { e.preventDefault(); A[act](id, k); }
});
document.addEventListener("toggle", (e) => { const d = e.target; if (d.dataset && d.dataset.tog) { if (d.open) { if (st.open !== d.dataset.tog) { st.open = d.dataset.tog; render(); } } else if (st.open === d.dataset.tog) { st.open = null; render(); } } }, true);
document.addEventListener("change", async (e) => {
  if (e.target.id === "me") { st.me = e.target.value; try { localStorage.setItem("seo-me", st.me); } catch {} render(); }
  if (e.target.id === "stagesel") A.stage(e.target.dataset.id, e.target.value);
  if (e.target.id === "importfile") {
    const file = e.target.files[0]; if (!file) return;
    let data; try { data = JSON.parse(await file.text()); } catch { return toast("That file isn't a valid backup."); }
    modal("Restore from backup?", `<p class="small soft">This writes ${COLS.reduce((n, c) => n + ((data[c] || []).length), 0)} records from ${h(file.name)} into shared storage, overwriting records with the same ID. Records not in the file are kept.</p><p id="setupmsg" class="tiny muted"></p>`,
      async () => { await setupFromSnapshot({ ...data, meta: data.meta || st.meta }, `Restored from ${file.name}`); }, "Restore");
  }
});
document.addEventListener("input", (e) => {
  if (e.target.id === "tq" || e.target.id === "kq") { const k = e.target.id; st.f[k] = e.target.value; clearTimeout(st.qt); st.qt = setTimeout(() => { render(); const el = document.getElementById(k); if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); } }, 250); }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") { const m = $(".modalwrap"); if (m) m.remove(); else if (st.open?.startsWith("p:") || st.drawer) { st.open = null; st.drawer = null; $("#layer").innerHTML = ""; } } });
const route = () => { const v = location.hash.slice(1); st.view = ["home", "tasks", "pages", "approvals", "visibility", "performance"].includes(v) ? v : "home"; render(); window.scrollTo(0, 0); };
window.addEventListener("hashchange", route);
route();
init();
}
