/**
 * Site search helpers: turn a visitor's query into a safe MongoDB filter, rank what comes
 * back, and cut a short excerpt around the first match. Pure functions, so they can be
 * tested without a database (routes/search.js does the querying).
 */

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Up to 5 words of at least 2 characters, as case-insensitive literal patterns. */
export function queryTerms(q) {
  return String(q || '')
    .trim()
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .slice(0, 5)
    .map((t) => new RegExp(escapeRegex(t), 'i'));
}

/** Every term must appear in at least one of the fields. */
export function buildFilter(terms, fields) {
  return { $and: terms.map((re) => ({ $or: fields.map((f) => ({ [f]: re })) })) };
}

const plain = (text) =>
  String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[#*_`>]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** About `length` characters of the first field that matches, centred on the match. */
export function excerpt(texts, terms, length = 160) {
  const candidates = texts.map(plain).filter(Boolean);
  for (const text of candidates) {
    const hit = terms.map((re) => text.search(re)).filter((i) => i >= 0).sort((a, b) => a - b)[0];
    if (hit === undefined) continue;
    let start = Math.max(0, hit - Math.floor(length / 3));
    // Begin at a word, not halfway through one
    if (start > 0) {
      const space = text.indexOf(' ', start);
      if (space !== -1 && space < hit) start = space + 1;
    }
    let end = Math.min(text.length, start + length);
    if (end < text.length) {
      const space = text.lastIndexOf(' ', end);
      if (space > hit) end = space;
    }
    return `${start > 0 ? '…' : ''}${text.slice(start, end).trim()}${end < text.length ? '…' : ''}`;
  }
  const first = candidates[0] || '';
  return first.length > length ? `${first.slice(0, length).trim()}…` : first;
}

/** 3 = the whole query is in the title, 2 = some word is, 1 = only the body matched. */
export function score(title, q, terms) {
  const t = String(title || '').toLowerCase();
  if (t.includes(String(q).trim().toLowerCase())) return 3;
  return terms.some((re) => re.test(t)) ? 2 : 1;
}
