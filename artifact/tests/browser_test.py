import json, os, shutil, http.server, threading, functools
from playwright.sync_api import sync_playwright
# Browser tests for the SEO Control Centre against the fictional example workspace.
# Needs: pip install playwright && playwright install chromium. Run: python3 artifact/tests/browser_test.py
import tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, "..", "source")
WS = os.path.join(HERE, "..", "..", "examples", "synthetic-company", "workspace.json")
T = tempfile.mkdtemp(prefix="cc-site-"); SHOTS = os.environ.get("SHOTS", T)
for f in ("app.js", "logic.js"): shutil.copy(f"{SRC}/{f}", T)
shutil.copy(WS, f"{T}/workspace.json"); N = sum(len(v) for k, v in json.load(open(WS)).items() if isinstance(v, list))
html = open(f"{SRC}/index.html").read().replace('<script src="logic.js"></script>', '<script src="mock.js"></script><script src="logic.js"></script>')
open(f"{T}/index.html", "w").write(html); shutil.copy(os.path.join(HERE, "mock.js"), T)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8765), functools.partial(type("Quiet", (http.server.SimpleHTTPRequestHandler,), {"log_message": lambda *a: None}), directory=T))
threading.Thread(target=srv.serve_forever, daemon=True).start()
R = []
def ok(name, cond, d=""): R.append(("PASS" if cond else "FAIL", name, str(d)[:160]))
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1280, "height": 900}); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type == "error" and errs.append(m.text))
    pg.goto("http://127.0.0.1:8765/index.html#home"); pg.wait_for_selector("text=Set up the shared workspace", timeout=15000)
    ok("Empty storage shows the setup screen", True)
    pg.click("[data-act=setup]"); pg.wait_for_selector("text=What's happening with SEO", timeout=120000)
    ok("Workspace loads into shared storage", pg.evaluate("window.__writes") >= N, (pg.evaluate("window.__writes"), N))
    pg.screenshot(path=f"{SHOTS}/home.png", full_page=True)
    t = pg.inner_text("main"); ok("Home answers next action / blocked / waiting / indexation", all(s in t for s in ["Most important next action", "Blocked", "Who we're waiting for", "Indexation checks"]))
    ok("Home shows 0 pages ready to publish", "0\nPages ready to publish" in t)
    # tasks
    pg.goto("http://127.0.0.1:8765/index.html#tasks"); pg.wait_for_selector("text=My tasks")
    ok("All five task buckets present", all(f in pg.inner_text("main") for f in ["My tasks ·", "Waiting for someone else ·", "Waiting for approval ·", "Blocked ·", "Completed ·"]))
    pg.click("[data-act=ftask][data-f='Blocked']"); pg.click("details[data-tog='t:T-101'] summary"); pg.wait_for_selector("[data-act=taskstatus][data-id='T-101']")
    pg.click("[data-act=taskstatus][data-id='T-101']"); pg.select_option(".modal select[name=status]", "Completed"); pg.fill(".modal textarea[name=evidence]", ""); pg.click(".modal button[type=submit]")
    ok("Completing a task without evidence is refused", "completion evidence" in pg.inner_text(".modal"))
    pg.select_option(".modal select[name=status]", "In progress"); pg.fill(".modal input[name=next]", "Testing next"); pg.click(".modal button[type=submit]"); pg.wait_for_timeout(300)
    rec = pg.evaluate("""JSON.parse(sessionStorage.getItem('mockdb')).find(([k])=>k==='tasks/T-101')[1]""")
    ok("Task status update persists to storage", rec["status"] == "In progress" and rec["updatedBy"] == "u-test", rec["status"])
    # pages
    pg.goto("http://127.0.0.1:8765/index.html#pages"); pg.wait_for_selector("text=Content pages")
    ok("19 page cards", pg.locator("[data-act=openpage]").count() == 19, pg.locator("[data-act=openpage]").count())
    pg.click("[data-act=openpage][data-id=P04]"); pg.wait_for_selector(".panel")
    ok("Generate draft disabled while gate is blocked", pg.is_disabled(".panel [data-act=generate]"))
    ok("Gate lists the missing information", "Missing information: limitations" in pg.inner_text(".panel"))
    pg.screenshot(path=f"{SHOTS}/page-detail.png")
    pg.select_option("#stagesel", "Published"); pg.wait_for_selector("text=Can't move this page yet")
    ok("Can't jump to Published", "publishing approval" in pg.inner_text(".modal").lower()); pg.click(".modal button[type=submit]")
    # record a brief approval without approver -> refused
    pg.click(".panel [data-act=approve][data-k=brief]"); pg.select_option(".modal select[name=status]", "Approved"); pg.click(".modal button[type=submit]")
    ok("Approval without name/date refused", "Name the person" in pg.inner_text(".modal"))
    pg.fill(".modal input[name=by]", "Founder (test)"); pg.fill(".modal input[name=date]", "2027-01-05"); pg.click(".modal button[type=submit]"); pg.wait_for_timeout(300)
    pg.click(".panel [data-act=approve][data-k=publishing]"); pg.select_option(".modal select[name=status]", "Approved"); pg.fill(".modal input[name=by]", "X"); pg.fill(".modal input[name=date]", "2027-01-05"); pg.click(".modal button[type=submit]")
    ok("Publishing approval refused before content approvals", "content approvals" in pg.inner_text(".modal")); pg.click(".modal [data-x]")
    # make gate open in storage: approve brief, info, originality, decisions
    pg.evaluate("""(async()=>{const db=await claude.use('db');const p=(await db.doc('pages/P04').get()).data();
      p.approvals.brief={status:'Approved',by:'SEO lead (test)',date:'2027-01-06'};p.info=p.info.map(i=>({...i,state:(i.state==='Missing'||i.state==='Conflicting')?'Approved':i.state,value:i.value||'test value',source:i.source||'test source'}));
      p.originality={type:'Actual product demonstration',insight:'Sample day board walkthrough (test)'};await db.doc('pages/P04').set(p);
      for(const id of ['D1']){const q=(await db.doc('questions/'+id).get()).data();q.status='Approved';q.approvedBy='Founder (test)';q.approvalDate='2027-01-05';q.decision='Signed off';await db.doc('questions/'+id).set(q);} })()""")
    pg.wait_for_timeout(500)
    ok("Generate draft enabled once every gate condition holds", not pg.is_disabled(".panel [data-act=generate]"))
    pg.click(".panel [data-act=generate]"); pg.wait_for_selector("text=Draft for review", timeout=10000)
    pr = pg.evaluate("window.__lastPrompt")
    ok("Draft prompt forbids invented facts and carries recorded facts only", "Use ONLY the facts" in pr and "test value" in pr)
    ok("Page moved to Draft", pg.evaluate("""JSON.parse(sessionStorage.getItem('mockdb')).find(([k])=>k==='pages/P04')[1].stage""") == "Draft")
    pg.click(".panel button[data-act=closepanel]")
    # approvals
    pg.goto("http://127.0.0.1:8765/index.html#approvals"); pg.wait_for_selector("text=Approvals & questions")
    tt = pg.inner_text("main"); ok("Grouped by team", all(x in tt for x in ["Founder", "Legal", "Engineering"]))
    pg.click("details[data-tog='q:D9'] summary"); pg.wait_for_selector("[data-act=qanswer][data-id=D9]"); pg.click("[data-act=qanswer][data-id=D9]")
    pg.select_option(".modal select[name=status]", "Approved"); pg.click(".modal button[type=submit]")
    ok("Question approval needs approver, date and decision", "Name who approved" in pg.inner_text(".modal")); pg.click(".modal [data-x]")
    # visibility
    pg.goto("http://127.0.0.1:8765/index.html#visibility"); pg.wait_for_selector("text=Google visibility")
    ok("Header shows the company's domains from the workspace", "kettlewick.example" in pg.inner_text("#site"))
    pg.click("details[data-tog='u:U02'] summary"); pg.wait_for_timeout(200); ok("Published example URL shows its inspection history", "2026-11-10" in pg.inner_text("details[data-tog='u:U02']"))
    pg.click("details[data-tog='u:U01'] summary"); pg.wait_for_selector("[data-act=idxresult][data-id=U01]"); pg.click("[data-act=idxresult][data-id=U01]")
    pg.select_option(".modal select[name=status]", "Indexed"); pg.fill(".modal input[name=date]", ""); pg.click(".modal button[type=submit]")
    ok("Indexed without a date is refused", "Add the date" in pg.inner_text(".modal"))
    pg.fill(".modal input[name=date]", "2027-02-01"); pg.click(".modal button[type=submit]"); pg.wait_for_timeout(300)
    ok("Dated GSC result recorded", "Indexed" in pg.inner_text("details[data-tog='u:U01']"))
    # performance & keywords
    pg.goto("http://127.0.0.1:8765/index.html#performance"); pg.wait_for_selector("text=Organic clicks (GSC)")
    ok("Audience split comes from workspace settings", "Shop owners vs Technicians" in pg.inner_text("main"))
    pg.click("[data-act=openbatch][data-id=B001]"); pg.wait_for_selector("text=B001 ·"); ok("B001 opens, locked", "Historical · locked" in pg.inner_text("main"))
    pg.click("[data-act=addbatch]"); pg.fill(".modal textarea[name=rows]", "repair visit scheduling app, Market A, 90, 12, Commercial"); pg.click(".modal button[type=submit]"); pg.wait_for_timeout(400)
    ok("New keyword batch added", pg.evaluate("""JSON.parse(sessionStorage.getItem('mockdb')).filter(([k])=>k.startsWith('batches/')).length""") == 3)
    pg.click("[data-act=addperf]"); pg.fill(".modal input[name=periodStart]", "2026-12-01"); pg.fill(".modal input[name=periodEnd]", "2026-12-31"); pg.fill(".modal input[name=clicks]", "10"); pg.fill(".modal input[name=sessions]", "40"); pg.click(".modal button[type=submit]")
    ok("GSC and GA4 numbers can't be mixed in one record", "GA4 numbers can't go" in pg.inner_text(".modal"))
    pg.fill(".modal input[name=sessions]", ""); pg.fill(".modal input[name=impressions]", "200"); pg.click(".modal button[type=submit]"); pg.wait_for_timeout(400)
    ok("Monthly record shows KPI with CTR", "5.0%" in pg.inner_text("main"))
    # history + persistence after reload
    pg.click("[data-act=drawer][data-k=history]"); pg.wait_for_selector(".panel"); ht = pg.inner_text(".panel")
    ok("History shows who changed what", "Test user" in ht and "T-101" in ht)
    pg.reload(); pg.wait_for_selector("text=Keyword batches", timeout=15000)
    ok("Data persists after reload", pg.evaluate("""JSON.parse(sessionStorage.getItem('mockdb')).find(([k])=>k==='tasks/T-101')[1].status""") == "In progress")
    # export
    pg.click("[data-act=drawer][data-k=data]"); pg.click("[data-act=export]"); pg.wait_for_timeout(300)
    ok("Export backup produces JSON", pg.evaluate("window.__saved && window.__saved.filename.endsWith('.json')"))
    # mobile
    dump = pg.evaluate("sessionStorage.getItem('mockdb')")
    m = b.new_page(viewport={"width": 375, "height": 800}); m.add_init_script("sessionStorage.setItem('mockdb', " + json.dumps(dump) + ")"); m.goto("http://127.0.0.1:8765/index.html#home"); m.wait_for_selector("text=What's happening with SEO", timeout=15000)
    ok("No horizontal overflow on a phone", m.evaluate("document.documentElement.scrollWidth <= 380"), m.evaluate("document.documentElement.scrollWidth"))
    m.screenshot(path=f"{SHOTS}/mobile.png", full_page=False)
    # read-only snapshot mode
    ok("No script errors", not errs, errs[:3])
    b.close()
srv.shutdown()
for r in R: print(" | ".join(r))
F = sum(r[0] == "FAIL" for r in R); print("FAILURES:", F); raise SystemExit(1 if F else 0)
