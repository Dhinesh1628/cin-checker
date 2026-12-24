/** Helpers shared by both validators. */

/** Upper-cases a-z only, so a look-alike foreign letter still shows up as an error. */
export const upper = (text: string): string => text.replace(/[a-z]/g, (c) => c.toUpperCase());

const EDGE = /^[\s\u200B-\u200F\u2060\uFEFF]+|[\s\u200B-\u200F\u2060\uFEFF]+$/g;

/** Trims whitespace and invisible characters from the ends. The inside is left alone. */
export const normalise = (line: string): string => upper(line.replace(EDGE, ""));

export const count = (n: number, noun: string): string => `${n} ${noun}${n === 1 ? "" : "s"}`;

/** Names the characters that are not A-Z or 0-9, for use in a message. */
export function describeForeign(text: string, allowed = /[A-Z0-9]/): string | null {
  const found = [...new Set([...text].filter((c) => !allowed.test(c)))];
  if (found.length === 0) return null;
  const names = found.slice(0, 4).map((c) => {
    if (/\s/.test(c)) return "a space";
    if (/[\u200B-\u200F\u2060\uFEFF\u00AD]/.test(c)) return "an invisible character";
    if (/[\u2010-\u2015\u2212-]/.test(c)) return "a dash";
    return (c.codePointAt(0) ?? 0) > 127 ? `“${c}” (not a plain English letter or digit)` : `“${c}”`;
  });
  return [...new Set(names)].join(", ");
}

/** Removes separators people add for readability. Used for suggestions only. */
export const stripSeparators = (text: string): string =>
  text.normalize("NFKC").replace(/[\s\u200B-\u200F\u2060\uFEFF\u00AD\u2010-\u2015\u2212\-./_,;:"'“”‘’()[\]|]/g, "");

const DIGIT_FOR: Readonly<Record<string, string>> = { O: "0", Q: "0", D: "0", I: "1", L: "1", Z: "2", S: "5", G: "6", B: "8" };
const LETTERS_FOR: Readonly<Record<string, string>> = { "0": "OD", "1": "IL", "2": "Z", "4": "A", "5": "S", "6": "G", "7": "T", "8": "B" };

export const lookAlikeDigit = (letter: string): string | null => DIGIT_FOR[letter] ?? null;

export const asDigits = (text: string): string => text.replace(/[A-Z]/g, (c) => DIGIT_FOR[c] ?? c);

/** Every way to read look-alike digits as letters. Only call it on short text. */
export function asLetters(text: string): string[] {
  let options = [""];
  for (const c of text) {
    const choices = [...(LETTERS_FOR[c] ?? c)];
    options = options.flatMap((o) => choices.map((x) => o + x));
  }
  return options;
}
