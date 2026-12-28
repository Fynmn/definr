// Server only: import this from getServerSideProps so the 5 MB of real
// definitions never reach the browser.
import data from "../src/data.json";
import entries from "../src/entries";

const jokes = new Map(
  entries.map(([word, pos, senses, extra]) => [
    word,
    { word, pos, senses, ...extra },
  ])
);

// data.json has thousands of capitalised keys ("Monday", "DNA"), so index them
// by lowercase and keep the original spelling for display.
const real = new Map();
for (const [word, senses] of Object.entries(data)) {
  const key = word.toLowerCase();
  const existing = real.get(key);
  if (existing) existing.senses = [...existing.senses, ...senses];
  else real.set(key, { word, senses });
}

const allWords = [...new Set([...jokes.keys(), ...real.keys()])];

// How far Ibid has got. Every other word still has its real definition.
// The next batch takes him to this many. The promise shrinks as entries land,
// and disappears once they are all in.
const NEXT_GOAL = 1187;
const onTheWay = Math.max(0, NEXT_GOAL - jokes.size);
export const progress = {
  done: jokes.size,
  onTheWay,
  left: allWords.length - jokes.size - onTheWay,
};

export function normalize(raw) {
  const text = Array.isArray(raw) ? raw[0] : raw;
  return (text || "").trim().replace(/\s+/g, " ").toLowerCase().slice(0, 60);
}

function has(word) {
  return jokes.has(word) || real.has(word);
}

function resolve(word) {
  if (jokes.has(word)) return word;
  const singular = /[^s]s$/.test(word) && word.length > 3 && word.slice(0, -1);
  if (singular && jokes.has(singular)) return singular;
  if (real.has(word)) return word;
  if (singular && real.has(singular)) return singular;
  return null;
}

export function lookup(query) {
  const word = resolve(query);
  if (!word) return { found: false, word: query, suggestions: suggest(query) };

  const joke = jokes.get(word) || null;
  const actual = real.get(word) || null;
  return {
    found: true,
    word: joke ? word : actual.word,
    joke,
    real: actual ? actual.senses : null,
  };
}

export function randomWord({ letter, not } = {}) {
  const pick = (words) => words[Math.floor(Math.random() * words.length)];
  const candidates = [...jokes.keys()].filter(
    (w) => w !== not && (!letter || w.startsWith(letter))
  );
  if (candidates.length) return pick(candidates);
  return pick(allWords.filter((w) => !letter || w.startsWith(letter))) || "word";
}

// Edit distance where swapping two neighbouring letters counts as one slip.
function distance(a, b, max) {
  let beforePrev = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        row[j] = Math.min(row[j], beforePrev[j - 2] + 1);
      }
    }
    if (Math.min(...row) > max) return Infinity;
    beforePrev = prev;
    prev = row;
  }
  return prev[b.length];
}

function suggest(query) {
  const max = Math.min(3, Math.max(1, Math.floor(query.length / 3)));
  return allWords
    .filter((w) => Math.abs(w.length - query.length) <= max)
    .map((w) => ({
      w,
      // Break ties toward words with jokes, then the same first letter.
      score:
        distance(query, w, max) -
        (jokes.has(w) ? 0.4 : 0) -
        (w[0] === query[0] ? 0.3 : 0),
    }))
    .filter(({ score }) => score <= max)
    .sort((a, b) => a.score - b.score)
    .slice(0, 3)
    .map(({ w }) => (jokes.has(w) ? w : real.get(w).word));
}

export function brokenReferences() {
  return entries.flatMap(([word, , , extra]) =>
    (extra.see || []).filter((s) => !has(s)).map((s) => `${word} → ${s}`)
  );
}
