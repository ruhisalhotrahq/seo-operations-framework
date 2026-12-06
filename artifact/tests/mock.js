// In-memory stand-in for claude.use("db" | "user" | "sample" | "downloads") — for local testing only.
(function () {
  const store = new Map(); const subs = [];
  const KEY = "mockdb"; try { const saved = sessionStorage.getItem(KEY); if (saved) for (const [k, v] of JSON.parse(saved)) store.set(k, v); } catch {}
  const persist = () => { try { sessionStorage.setItem(KEY, JSON.stringify([...store])); } catch {} };
  const snapDoc = (path) => ({ id: path.split("/").pop(), exists: store.has(path), data: () => store.has(path) ? JSON.parse(JSON.stringify(store.get(path))) : undefined, metadata: { fromCache: false, hasPendingWrites: false } });
  const colDocs = (col) => [...store.keys()].filter((k) => k.startsWith(col + "/") && k.split("/").length === col.split("/").length + 1).sort().map(snapDoc);
  const notify = () => { persist(); for (const s of subs) setTimeout(s, 0); };
  const doc = (path) => ({ id: path.split("/").pop(), path, async get() { return snapDoc(path); },
    async set(d) { window.__writes = (window.__writes || 0) + 1; store.set(path, JSON.parse(JSON.stringify(d))); notify(); },
    async update(d) { if (!store.has(path)) throw { code: "invalid_argument", message: "missing" }; store.set(path, { ...store.get(path), ...JSON.parse(JSON.stringify(d)) }); notify(); },
    async delete() { store.delete(path); notify(); },
    onSnapshot(next) { const f = () => next(snapDoc(path)); subs.push(f); setTimeout(f, 5); return () => {}; } });
  const collection = (col) => ({ path: col, doc: (id) => doc(col + "/" + (id || Math.random().toString(36).slice(2))),
    async get() { const d = colDocs(col); return { docs: d, size: d.length, empty: !d.length }; },
    onSnapshot(next) { const f = () => { const d = colDocs(col); next({ docs: d, size: d.length, empty: !d.length, metadata: { fromCache: false } }); }; subs.push(f); setTimeout(f, 5); return () => {}; } });
  const db = { doc, collection };
  const user = { async id() { return "u-test"; }, async can() { return true; }, async isOwner() { return true; }, async profiles(ids) { return Object.fromEntries(ids.map((i) => [i, { name: i === "u-test" ? "Test user" : "" }])); } };
  const sample = async (prompt) => { window.__lastPrompt = prompt; return { text: "TITLE: Test draft\n\n## Section\nUses only recorded facts. [NEEDS: example]" }; };
  const downloads = { async save(r) { window.__saved = r; return { status: "saved" }; } };
  window.claude = { use: async (n) => ({ db, user, sample, downloads }[n] ?? null) };
})();
