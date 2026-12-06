// Small text helpers shared by the modules.
export const norm = (s) => String(s ?? '').toLowerCase().replace(/[‐-―]/g, '-').replace(/[^a-z0-9\s-]/g, ' ').replace(/[-\s]+/g, ' ').trim();

export const containsPhrase = (haystack, phrase) => {
  const h = ` ${norm(haystack)} `; const p = norm(phrase);
  return p.length > 0 && h.includes(` ${p} `);
};

export function wordShingles(text, n = 3) {
  const w = norm(text).split(' ').filter(Boolean); const out = new Set();
  for (let i = 0; i + n <= w.length; i++) out.add(w.slice(i, i + n).join(' '));
  return out;
}

export function jaccard(a, b) {
  if (!a.size && !b.size) return 0;
  let inter = 0; for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

// Collect every string inside a nested value (used for privacy scans and visibility checks).
export function allStrings(value, path = '$', out = []) {
  if (value == null) return out;
  if (typeof value === 'string') out.push({ path, value });
  else if (Array.isArray(value)) value.forEach((v, i) => allStrings(v, `${path}[${i}]`, out));
  else if (typeof value === 'object') for (const [k, v] of Object.entries(value)) allStrings(v, `${path}.${k}`, out);
  return out;
}

export function allKeys(value, out = new Set()) {
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) { out.add(k); allKeys(v, out); }
  return out;
}
