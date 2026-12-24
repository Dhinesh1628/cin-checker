import type { Result, Validation } from "../types/identifier";
import { suggestCin, validateCin } from "./cinValidator";
import { displayLlpin, validateLlpin } from "./llpinValidator";
import { normalise, stripSeparators, upper } from "./text";

export { normalise };

/** Most identifiers one batch may hold. */
export const MAX_BATCH = 500;

const LINE_BREAK = /\r\n|\r|\n/;
export const splitLines = (text: string): string[] => text.split(LINE_BREAK);

/** Number of lines that hold something. Blank lines are not identifiers. */
export const countIdentifiers = (text: string): number =>
  splitLines(text).filter((line) => normalise(line) !== "").length;

/** Other Indian ID numbers that get pasted by mistake. */
function nameOtherId(text: string): string | null {
  if (/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][A-Z0-9]Z[A-Z0-9]$/.test(text)) return "This looks like a GSTIN, a tax registration number.";
  if (/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(text)) return "This looks like a PAN, a tax number.";
  if (/^F[0-9]{5}$/.test(text)) return "This looks like an FCRN, the number for a foreign company’s office in India.";
  if (/^[0-9]{8}$/.test(text)) return "This looks like a DIN, a director’s number.";
  if (/^[0-9]{5,6}$/.test(text)) return "This looks like only the registration number from the end of a CIN.";
  return null;
}

const CIN_IN_TEXT = /(?<![A-Z0-9])[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}(?![A-Z0-9])/g;
const LLPIN_IN_TEXT = /(?<![A-Z0-9])[A-Z]{3}-?[0-9]{4}(?![A-Z0-9-])/g;

/**
 * Finds identifiers inside a longer line, such as a row copied from a spreadsheet.
 * "lost" is true when the rest of the line holds something like a mistyped
 * identifier, which a suggestion would silently throw away.
 */
function findInside(line: string): { found: string[]; lost: boolean } | null {
  const found = [...line.matchAll(CIN_IN_TEXT), ...line.matchAll(LLPIN_IN_TEXT)]
    .sort((a, b) => a.index - b.index)
    .map((m) => m[0]);
  if (found.length === 0) return null;
  const words = line.replace(CIN_IN_TEXT, " ").replace(LLPIN_IN_TEXT, " ");
  const rest = words.replace(/[^A-Z0-9]/g, "");
  // Only stray digits left over: they may belong to the number, so do not call them "other text".
  if (found.length === 1 && !/[A-Z]/.test(rest)) return null;
  const lost = words.split(/[^A-Z0-9-]+/).some((w) => w.length >= 6 && /[A-Z]/.test(w) && /[0-9]/.test(w));
  return { found, lost };
}

/** Several CINs run together, as happens when line breaks are lost. */
function splitJoined(line: string): string[] | null {
  if (line.length <= 21 || line.length % 21 !== 0) return null;
  const chunks = line.match(/.{21}/g) ?? [];
  return chunks.every((c) => /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(c)) ? chunks : null;
}

function unknown(identifier: string, detail: string, suggestions: string[] = []): Validation {
  return {
    type: "UNKNOWN",
    status: "invalid",
    identifier,
    segments: [{ key: "whole", label: "Input", text: identifier, meaning: null, status: "error" }],
    issues: [{
      segment: "whole",
      severity: "error",
      message: "Unrecognised identifier format.",
      expected: "A 21-character CIN or a 7-character LLPIN",
      received: identifier.length > 80 ? `${identifier.slice(0, 80)}…` : identifier,
    }],
    notes: [detail],
    cin: null,
    suggestions,
  };
}

/** Decides what an identifier is meant to be, then validates it. */
export function checkIdentifier(line: string, thisYear: number = new Date().getFullYear()): Validation {
  const text = normalise(line);

  const joined = splitJoined(text);
  if (joined) return unknown(text, "Several CINs are joined together. Put each one on its own line.", joined);
  const inside = findInside(text);
  if (inside) {
    return unknown(
      text,
      "This line has more than one identifier, or other text around it. Put each identifier on its own line.",
      inside.lost ? [] : inside.found,
    );
  }

  const bare = upper(stripSeparators(text));
  const other = nameOtherId(bare);
  if (other) return unknown(text, `${other} This checker accepts CINs and LLPINs.`);

  const digits = (bare.match(/[0-9]/g) ?? []).length;
  const looksLikeCin =
    /^[LU][0-9]{4}/.test(bare) && bare.length <= 27 && !/^[LU][0-9]{4}$/.test(bare) ||
    (bare.length >= 15 && bare.length <= 27 && digits >= 8 && /[A-Z]/.test(bare)) ||
    suggestCin(text, thisYear).length > 0;
  if (looksLikeCin) return validateCin(text, thisYear);

  const looksLikeLlpin =
    bare.length >= 5 && bare.length <= 9 && /[A-Z]/.test(bare.slice(0, 3)) && /[0-9]/.test(bare.slice(2));
  if (looksLikeLlpin) return validateLlpin(text);

  return unknown(text, "This checker accepts CINs (21 characters) and LLPINs (7 characters, such as AAB-4321).");
}

/** CINs compare as typed. LLPINs compare without the optional hyphen. */
const sameAs = (v: Validation): string => (v.type === "LLPIN" && v.status === "valid" ? displayLlpin(v.identifier) : v.identifier);

export class BatchLimitError extends Error {
  constructor(readonly found: number) {
    super(`Too many identifiers: ${found}. The limit is ${MAX_BATCH}.`);
    this.name = "BatchLimitError";
  }
}

const CHUNK = 100;
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * Checks a pasted list, one identifier per line. Blank lines are skipped and
 * repeats are kept. Work is done in chunks so the page stays responsive.
 */
export async function checkBatch(text: string, thisYear: number = new Date().getFullYear()): Promise<Result[]> {
  const found = countIdentifiers(text);
  if (found > MAX_BATCH) throw new BatchLimitError(found);

  const results: Result[] = [];
  const firstLine = new Map<string, number>();
  for (const [index, source] of splitLines(text).entries()) {
    if (normalise(source) === "") continue;
    const validation = checkIdentifier(source, thisYear);
    const key = sameAs(validation);
    const line = index + 1;
    const first = firstLine.get(key);
    if (first === undefined) firstLine.set(key, line);
    results.push({ ...validation, id: results.length, line, source, duplicateOf: first ?? null });
    if (results.length % CHUNK === 0) await pause();
  }
  return results;
}
