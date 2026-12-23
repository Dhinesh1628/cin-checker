import type { SegmentKey, Validation } from "../types/identifier";
import { checkSegment, CIN_SEGMENTS, explainSegment } from "./cinValidator";
import { checkIdentifier } from "./identifierParser";
import { normalise } from "./text";

/** One part of the number being typed. "pending" means it is not finished yet. */
export interface LiveSegment {
  key: SegmentKey;
  label: string;
  text: string;
  /** How many characters this part should have. */
  length: number;
  meaning: string | null;
  status: "ok" | "review" | "error" | "pending";
}

export type LiveReading =
  | { kind: "empty" }
  /** Right so far, but not complete. No verdict yet. */
  | { kind: "typing"; type: "CIN" | "LLPIN"; segments: LiveSegment[]; typed: number; total: number }
  | { kind: "checked"; result: Validation; segments: LiveSegment[] };

/** True while the text could still grow into a CIN: each character is the right sort for its position. */
function couldBecomeCin(text: string): boolean {
  if (text.length >= 21 || !/^[LU]/.test(text)) return false;
  return CIN_SEGMENTS.every((s) => {
    const part = text.slice(s.start, s.end);
    return s.unit === "digit" ? /^[0-9]*$/.test(part) : /^[A-Z]*$/.test(part);
  });
}

function typingCin(text: string, thisYear: number): LiveSegment[] {
  return CIN_SEGMENTS.map((s) => {
    const part = text.slice(s.start, s.end);
    const length = s.end - s.start;
    const base = { key: s.key, label: s.label, text: part, length };
    if (part.length < length) return { ...base, meaning: null, status: "pending" };
    const issue = checkSegment(s.key, part, thisYear);
    if (issue) return { ...base, meaning: issue.message, status: issue.severity };
    return { ...base, meaning: explainSegment(s.key, part), status: "ok" };
  });
}

function typingLlpin(text: string): LiveSegment[] {
  const plain = text.replace("-", "");
  const letters = plain.slice(0, 3);
  const digits = plain.slice(3);
  return [
    { key: "series", label: "Series", text: letters, length: 3, meaning: letters.length === 3 ? "Three letters" : null, status: letters.length === 3 ? "ok" : "pending" },
    { key: "serial", label: "Serial number", text: digits, length: 4, meaning: null, status: "pending" },
  ];
}

/**
 * Reads one line while it is being typed. A half-finished number is not an
 * error, so it gets no verdict until it is complete or can no longer be right.
 */
export function readLive(line: string, thisYear: number = new Date().getFullYear()): LiveReading {
  const text = normalise(line);
  if (!text) return { kind: "empty" };

  if (couldBecomeCin(text)) {
    return { kind: "typing", type: "CIN", segments: typingCin(text, thisYear), typed: text.length, total: 21 };
  }
  if (/^(?:[A-Z]{1,3}|[A-Z]{3}-?[0-9]{0,3})$/.test(text)) {
    return { kind: "typing", type: "LLPIN", segments: typingLlpin(text), typed: text.replace("-", "").length, total: 7 };
  }

  const result = checkIdentifier(text, thisYear);
  const messageFor = (key: SegmentKey) => result.issues.find((i) => i.segment === key)?.message ?? null;
  return {
    kind: "checked",
    result,
    segments: result.segments.map((s) => ({ ...s, length: s.text.length, meaning: messageFor(s.key) ?? s.meaning })),
  };
}
