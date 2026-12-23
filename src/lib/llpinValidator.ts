import type { Issue, Segment, SegmentKey, Validation } from "../types/identifier";
import { asDigits, asLetters, count, describeForeign, lookAlikeDigit, stripSeparators } from "./text";

const LLPIN = /^[A-Z]{3}-?[0-9]{4}$/;

export const LLPIN_LIMITS =
  "Unlike a CIN, an LLPIN does not encode the LLP’s state, incorporation year or listing status.";

const error = (segment: SegmentKey, message: string, expected: string, received: string): Issue => ({
  segment, severity: "error", message, expected, received: received || "Nothing",
});

/** AAB4321 and AAB-4321 are the same LLPIN. */
export const displayLlpin = (text: string): string => {
  const plain = text.replace("-", "");
  return `${plain.slice(0, 3)}-${plain.slice(3)}`;
};

function suggestLlpin(identifier: string): string[] {
  const text = stripSeparators(identifier);
  if (text.length !== 7) return [];
  const letters = asLetters(text.slice(0, 3));
  if (letters.length !== 1) return [];
  const fixed = letters[0]! + asDigits(text.slice(3));
  return LLPIN.test(fixed) && fixed !== identifier ? [displayLlpin(fixed)] : [];
}

/** Validates text already known to be meant as an LLPIN. Expects normalised input. */
export function validateLlpin(identifier: string): Validation {
  const issues: Issue[] = [];
  const notes: string[] = [];

  // One hyphen is part of the format, after the third character or where the
  // letters meet the digits. The second case lets AA-4321 report its length.
  const body = /^(?:[^-]{3}-[^-]*|[A-Z]+-[0-9]+)$/.test(identifier) ? identifier.replace("-", "") : identifier;
  const foreign = describeForeign(body);
  const text = foreign ? stripSeparators(body) : body;

  if (foreign) {
    issues.push(error("whole", `Contains ${foreign}.`, "Three letters, an optional hyphen, four digits", identifier));
  }

  let letters: string;
  let digits: string;
  if (text.length === 7) {
    letters = text.slice(0, 3);
    digits = text.slice(3);
    if (/[0-9]/.test(letters)) {
      issues.push(error("series", "The first three characters must be letters.", "3 letters", letters));
    }
    const wrong = [...digits].find((c) => /[A-Z]/.test(c));
    if (wrong) {
      const digit = lookAlikeDigit(wrong);
      const hint = digit ? ` The letter ${wrong} may be ${digit === "0" ? "a zero" : `the digit ${digit}`}.` : "";
      issues.push(error("serial", `The last four characters must be digits.${hint}`, "4 digits", digits));
    }
  } else {
    issues.push(error(
      "whole",
      `Incorrect length. Expected 7 characters, received ${text.length}.`,
      "7 characters, not counting the hyphen",
      count(text.length, "character"),
    ));
    const m = /^([A-Z]*)([0-9]*)$/.exec(text);
    letters = m?.[1] ?? "";
    digits = m?.[2] ?? "";
    if (m && letters.length !== 3) {
      issues.push(error("series", `Has ${count(letters.length, "letter")} at the start, it needs 3.`, "3 letters", letters));
    }
    if (m && digits.length !== 4) {
      issues.push(error("serial", `Has ${count(digits.length, "digit")} at the end, it needs 4.`, "4 digits", digits));
    }
  }

  const bad = (key: SegmentKey) => issues.some((i) => i.segment === key);
  const segments: Segment[] = letters || digits
    ? [
        { key: "series", label: "Series", text: letters, meaning: bad("series") ? null : "Three letters, issued in order", status: bad("series") ? "error" : "ok" },
        { key: "serial", label: "Serial number", text: digits, meaning: bad("serial") ? null : "Four digits", status: bad("serial") ? "error" : "ok" },
      ]
    : [{ key: "whole", label: "Identifier", text: identifier, meaning: null, status: "error" }];

  const valid = issues.length === 0;
  if (valid && !text.startsWith("A")) {
    notes.push("The format is right, but every LLPIN we found while building this starts with A. Confirm this one with MCA.");
  }
  return {
    type: "LLPIN",
    status: valid ? "valid" : "invalid",
    identifier,
    segments,
    issues,
    notes,
    cin: null,
    suggestions: valid ? [] : suggestLlpin(identifier),
  };
}
