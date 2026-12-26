// Aide au vote : la réponse existe-t-elle sur Wikipédia ou dans le Wiktionnaire ?
// Simple indice, jamais un refus. Sans réseau ou en cas d'erreur, aucun indice n'est affiché.
const SITES = ['https://fr.wikipedia.org/w/api.php', 'https://fr.wiktionary.org/w/api.php'];
const clean = (s) => String(s).replace(/[|#<>[\]{}_]/g, ' ').replace(/\s+/g, ' ').trim();
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const forms = (w) => { const c = clean(w), low = c.toLowerCase(); return [...new Set([c, low, cap(low), low.replace(/(^|[\s'’-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())])].filter(Boolean); };

export function found(data, asked) {
  const q = data.query, to = {}, missing = new Set();
  for (const r of [...(q.normalized || []), ...(q.redirects || [])]) to[r.from] = r.to;
  for (const p of q.pages) if (p.missing || p.invalid) missing.add(p.title);
  const have = new Set(q.pages.map((p) => p.title));
  return asked.filter((t) => { for (let i = 0; i < 4 && to[t] && to[t] !== t; i++) t = to[t]; return have.has(t) && !missing.has(t); });
}
async function ask(site, titles) {
  const url = `${site}?action=query&format=json&formatversion=2&redirects=1&origin=*&titles=${encodeURIComponent(titles.join('|'))}`;
  const r = await fetch(url, { signal: AbortSignal.timeout(6000), referrerPolicy: 'no-referrer' });
  if (!r.ok) throw new Error(r.status);
  return found(await r.json(), titles);
}
// Renvoie les réponses introuvables sur les deux sites
export async function unknown(words) {
  const all = [...new Set(words)].map((w) => [w, forms(w)]), ok = new Set();
  const titles = [...new Set(all.flatMap(([, f]) => f))], jobs = [];
  for (let i = 0; i < titles.length; i += 50) for (const s of SITES) jobs.push(ask(s, titles.slice(i, i + 50)));
  for (const l of await Promise.all(jobs)) l.forEach((t) => ok.add(t));
  return all.filter(([, f]) => !f.some((t) => ok.has(t))).map(([w]) => w);
}
