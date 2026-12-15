const WORDS = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];

/** Small numbers as words ("four targets"), larger ones as digits. */
export function countWord(n: number): string {
  return WORDS[n] ?? String(n);
}
