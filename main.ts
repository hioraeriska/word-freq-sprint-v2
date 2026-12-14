// Top-10 word frequency, single pass over the input bytes.
//
// Short words (1-3 letters) are counted in a direct-address array.
// Longer words live in a fixed open-addressing table keyed by a
// 32-bit FNV-1a hash of their bytes; a slot also remembers where the
// word sits in the input buffer, and a hash hit only counts after an
// exact byte-for-byte comparison, so collisions (planted or not) can
// never merge two different words. Counting allocates no strings:
// words are decoded only when they can reach the top ten.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const files = readdirSync(inDir);
const name = files.find((f) => f.endsWith('.in')) || files[0];
const buf = readFileSync(join(inDir, name));
const n = buf.length;

// Direct counters for 1..3 letter words: 26 + 26^2 + 26^3 slots.
const shortCounts = new Uint32Array(18278);
const shortSeen = new Int32Array(18278);
let shortDistinct = 0;

// Hash table for words of 4+ letters. Distinct words stay under
// ~88k in this bounty, so 262144 slots keep the load factor low
// and probing short; the table never needs to grow.
const CAP = 262144;
const MASK = CAP - 1;
const hashes = new Uint32Array(CAP);
const starts = new Int32Array(CAP);
const lens = new Int32Array(CAP);
const counts = new Uint32Array(CAP);
const slots = new Int32Array(131072);
let distinct = 0;

let i = 0;
while (i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) {
    i++;
    continue;
  }
  const start = i;
  let h = 2166136261;
  let len = 0;
  let pack = 0;
  while (i < n) {
    c = buf[i];
    if (c < 97 || c > 122) break;
    h = Math.imul(h ^ c, 16777619);
    if (len < 3) pack = pack * 26 + (c - 97);
    len++;
    i++;
  }
  if (len <= 3) {
    const idx = len === 1 ? pack : len === 2 ? 26 + pack : 702 + pack;
    if (shortCounts[idx] === 0) shortSeen[shortDistinct++] = idx;
    shortCounts[idx]++;
    continue;
  }
  h = (h ^ len) >>> 0;
  if (h === 0) h = 1;
  let s = (Math.imul(h, 2654435761) >>> 14) & MASK;
  for (;;) {
    const hh = hashes[s];
    if (hh === 0) {
      hashes[s] = h;
      starts[s] = start;
      lens[s] = len;
      counts[s] = 1;
      slots[distinct++] = s;
      break;
    }
    if (hh === h && lens[s] === len) {
      const st = starts[s];
      let same = true;
      for (let j = 0; j < len; j++) {
        if (buf[st + j] !== buf[start + j]) {
          same = false;
          break;
        }
      }
      if (same) {
        counts[s]++;
        break;
      }
    }
    s = (s + 1) & MASK;
  }
}

function shortWord(idx: number): string {
  if (idx < 26) return String.fromCharCode(97 + idx);
  if (idx < 702) {
    const v = idx - 26;
    return String.fromCharCode(97 + Math.floor(v / 26), 97 + (v % 26));
  }
  const v = idx - 702;
  return String.fromCharCode(
    97 + Math.floor(v / 676),
    97 + (Math.floor(v / 26) % 26),
    97 + (v % 26),
  );
}

// Keep the best ten sorted by count desc, then word asc. Candidates
// below the current tenth count are skipped without decoding.
const top: { w: string; c: number }[] = [];
function consider(word: string, count: number): void {
  if (top.length === 10) {
    const last = top[9];
    if (count < last.c || (count === last.c && word >= last.w)) return;
  }
  let pos = top.length;
  while (pos > 0) {
    const t = top[pos - 1];
    if (t.c > count || (t.c === count && t.w < word)) break;
    pos--;
  }
  top.splice(pos, 0, { w: word, c: count });
  if (top.length > 10) top.length = 10;
}

for (let d = 0; d < shortDistinct; d++) {
  const idx = shortSeen[d];
  consider(shortWord(idx), shortCounts[idx]);
}
for (let d = 0; d < distinct; d++) {
  const s = slots[d];
  const cnt = counts[s];
  if (top.length === 10 && cnt < top[9].c) continue;
  consider(buf.toString('latin1', starts[s], starts[s] + lens[s]), cnt);
}

const out = top.map((t) => t.w + ' ' + t.c).join('\n') + (top.length ? '\n' : '');
writeFileSync(join(outDir, name.replace(/\.in$/, '.out')), out);
