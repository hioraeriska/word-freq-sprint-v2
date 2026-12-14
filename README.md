<!-- Schedule: dev until 2026-12-18T02:00:00Z, final hidden timing heat 2026-12-18T02:00:00Z to 2026-12-18T06:00:00Z. -->
# Fastest Top-10 Word Frequency Sprint

![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)
![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/hioraeriska/word-freq-sprint-v2/rank.svg)
![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/hioraeriska/word-freq-sprint-v2/reward.svg)

Single-pass byte scanner for the make.fun word-frequency sprint.
Words of one to three letters go to a direct-address counter array.
Longer words go to a fixed-size open-addressing hash table over the
input buffer: each slot stores the word hash, its offset and length,
and its count, and every hash hit is confirmed by comparing the exact
bytes, so planted hash collisions can never merge distinct words and
no per-word string is allocated while counting. The best ten are then
selected from the distinct entries only, ordered by count descending
and word ascending.

Run with Node.js 22: `node main.ts` reads the single `.in` file from
`MAKEFUN_INPUT_DIR` (default `/input`) and writes the matching `.out`
file to `MAKEFUN_OUTPUT_DIR` (default `/output`).
