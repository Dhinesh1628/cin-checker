import type { CinDetails, Issue, Segment, SegmentKey, Validation } from "../types/identifier";
import { COMPANY_TYPE_HINTS, findCompanyType } from "./companyTypes";
import { findState, STATE_HINTS } from "./stateCodes";
import { asDigits, asLetters, count, describeForeign, lookAlikeDigit, stripSeparators } from "./text";

export const CIN_LENGTH = 21;
/** India's first companies law dates from 1850, so no company can be older. */
export const FIRST_YEAR = 1850;

type CinKey = Extract<SegmentKey, "listing" | "industry" | "state" | "year" | "classification" | "registration">;

export const CIN_SEGMENTS: readonly { key: CinKey; label: string; start: number; end: number; unit: "letter" | "digit" }[] = [
  { key: "listing", label: "Listing", start: 0, end: 1, unit: "letter" },
  { key: "industry", label: "Industry code", start: 1, end: 6, unit: "digit" },
  { key: "state", label: "State", start: 6, end: 8, unit: "letter" },
  { key: "year", label: "Year", start: 8, end: 12, unit: "digit" },
  { key: "classification", label: "Company type", start: 12, end: 15, unit: "letter" },
  { key: "registration", label: "Registration number", start: 15, end: 21, unit: "digit" },
];

const error = (segment: SegmentKey, message: string, expected: string, received: string): Issue => ({
  segment, severity: "error", message, expected, received: received || "Nothing",
});

function checkDigits(key: CinKey, label: string, text: string, length: number): Issue | null {
  if (/^[0-9]+$/.test(text)) return null;
  const wrong = [...text].find((c) => !/[0-9]/.test(c)) ?? "";
  const digit = lookAlikeDigit(wrong);
  const hint = digit ? ` The letter ${wrong} may be ${digit === "0" ? "a zero" : `the digit ${digit}`}.` : "";
  return error(key, `${label} must be digits only.${hint}`, `${length} digits`, text);
}

export function checkSegment(key: CinKey, text: string, thisYear: number): Issue | null {
  switch (key) {
    case "listing":
      return text === "L" || text === "U"
        ? null
        : error(key, "Invalid listing indicator. Expected L or U.", "L (listed) or U (unlisted)", text);
    case "industry":
      return checkDigits(key, "Industry code", text, 5);
    case "state": {
      if (findState(text)) return null;
      const hint = Object.hasOwn(STATE_HINTS, text) ? ` ${STATE_HINTS[text]}.` : "";
      return error(key, `Unknown state code: ${text}.${hint}`, "A known two-letter code, such as MH", text);
    }
    case "year": {
      const range = `A year from ${FIRST_YEAR} to ${thisYear}`;
      const digits = checkDigits(key, "Year of incorporation", text, 4);
      if (digits) return digits;
      if (Number(text) > thisYear) return error(key, `Year of incorporation ${text} is in the future.`, range, text);
      if (Number(text) < FIRST_YEAR) {
        return error(key, `Year of incorporation ${text} is before India’s first companies law (${FIRST_YEAR}).`, range, text);
      }
      return null;
    }
    case "classification": {
      if (findCompanyType(text)) return null;
      const expected = "A known three-letter code, such as PLC or PTC";
      if (!/^[A-Z]{3}$/.test(text)) return error(key, "Company type must be three letters.", expected, text);
      const hint = Object.hasOwn(COMPANY_TYPE_HINTS, text) ? ` ${COMPANY_TYPE_HINTS[text]}.` : "";
      return {
        segment: key, severity: "review", expected, received: text,
        message: `Unrecognised company classification code.${hint}`,
      };
    }
    case "registration":
      if (text === "000000") return error(key, "Registration number cannot be all zeros.", "Six digits, not all zero", text);
      return checkDigits(key, "Registration number", text, 6);
  }
}

export function explainSegment(key: CinKey, text: string): string | null {
  switch (key) {
    case "listing": return text === "L" ? "Listed" : "Unlisted";
    case "industry": return "Activity code";
    case "state": {
      const found = findState(text);
      return found ? (found.registrar ? `${found.state} (${found.registrar})` : found.state) : null;
    }
    case "year": return "Year of incorporation";
    case "classification": return findCompanyType(text)?.name ?? null;
    case "registration": return "Number in the register";
  }
}

const whole = (text: string): Segment[] => [{ key: "whole", label: "Identifier", text, meaning: null, status: "error" }];

/** Splits text into the six segments. Returns null when their edges cannot be told apart. */
function split(text: string): Record<CinKey, string> | null {
  if (text.length === CIN_LENGTH) {
    return Object.fromEntries(CIN_SEGMENTS.map((s) => [s.key, text.slice(s.start, s.end)])) as Record<CinKey, string>;
  }
  const m = /^([LU]?)([0-9]*)([A-Z]{1,3})([0-9]*)([A-Z]{2,4})([0-9]*)$/.exec(text);
  if (!m) return null;
  const [, listing = "", industry = "", state = "", year = "", classification = "", registration = ""] = m;
  return { listing, industry, state, year, classification, registration };
}

function inspect(identifier: string, thisYear: number): { segments: Segment[]; issues: Issue[] } {
  const issues: Issue[] = [];
  const foreign = describeForeign(identifier);
  // Spaces and dashes are set aside so the rest can still be checked. The
  // identifier is rejected either way.
  const body = foreign && identifier.length !== CIN_LENGTH ? stripSeparators(identifier) : identifier;
  if (foreign) {
    issues.push(error("whole", `Contains ${foreign}.`, "Only letters A to Z and digits 0 to 9", identifier));
  }
  if (body.length !== CIN_LENGTH) {
    issues.push(error(
      "whole",
      `Incorrect length. Expected ${CIN_LENGTH} characters, received ${body.length}.`,
      count(CIN_LENGTH, "character"),
      count(body.length, "character"),
    ));
  }

  const parts = split(body);
  if (!parts) return { segments: whole(identifier), issues };

  const segments = CIN_SEGMENTS.map((spec): Segment => {
    const text = parts[spec.key];
    const need = spec.end - spec.start;
    const issue = text.length === need
      ? checkSegment(spec.key, text, thisYear)
      : error(
          spec.key,
          text ? `${spec.label} has ${count(text.length, spec.unit)}, it needs ${need}.` : `${spec.label} is missing.`,
          count(need, spec.unit),
          text,
        );
    if (issue) issues.push(issue);
    return {
      key: spec.key,
      label: spec.label,
      text,
      meaning: issue ? null : explainSegment(spec.key, text),
      status: !issue ? "ok" : issue.severity === "review" ? "review" : "error",
    };
  });
  return { segments, issues };
}

const isClean = (text: string, thisYear: number): boolean =>
  text.length === CIN_LENGTH && inspect(text, thisYear).issues.length === 0;

/**
 * Looks for a correction. Returns one only when exactly one works, because
 * choosing between two would be a guess.
 */
export function suggestCin(identifier: string, thisYear: number): string[] {
  const text = stripSeparators(identifier);
  const answers = new Set<string>();

  const tryLookAlikes = (candidate: string) => {
    const p = split(candidate);
    if (!p) return;
    const listing = p.listing === "1" || p.listing === "I" ? "L" : p.listing === "V" ? "U" : p.listing;
    for (const state of asLetters(p.state)) {
      for (const type of asLetters(p.classification)) {
        const fixed = listing + asDigits(p.industry) + state + asDigits(p.year) + type + asDigits(p.registration);
        if (isClean(fixed, thisYear)) answers.add(fixed);
      }
    }
  };

  if (text.length === CIN_LENGTH) tryLookAlikes(text);
  if (text.length === CIN_LENGTH + 1) {
    for (let i = 0; i < text.length; i++) {
      const shorter = text.slice(0, i) + text.slice(i + 1);
      if (isClean(shorter, thisYear)) answers.add(shorter);
    }
  }
  // 19786 at the end was probably 019786 with the leading zero lost.
  const short = /^([LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3})([1-9][0-9]{2,4})$/.exec(text);
  if (short) tryLookAlikes(short[1]! + short[2]!.padStart(6, "0"));

  answers.delete(identifier);
  return answers.size === 1 ? [...answers] : [];
}

/** Validates text already known to be meant as a CIN. Expects normalised input. */
export function validateCin(identifier: string, thisYear: number): Validation {
  const { segments, issues } = inspect(identifier, thisYear);
  const notes: string[] = [];
  const base = { type: "CIN" as const, identifier, segments, issues, notes };

  if (issues.some((i) => i.severity === "error")) {
    return { ...base, status: "invalid", cin: null, suggestions: suggestCin(identifier, thisYear) };
  }

  const p = split(identifier)!;
  const place = findState(p.state)!;
  const companyType = findCompanyType(p.classification);
  const cin: CinDetails = {
    listing: p.listing === "L" ? "Listed" : "Unlisted",
    industryCode: p.industry,
    stateCode: p.state,
    state: place.state,
    registrar: place.registrar ?? null,
    year: Number(p.year),
    classificationCode: p.classification,
    companyType: companyType?.name ?? null,
    registrationNumber: p.registration,
  };

  if (cin.listing === "Listed" && companyType?.isPrivate) {
    issues.push({
      segment: "listing", severity: "review",
      message: "Marked as listed, but this type of company cannot list its shares.",
      expected: `U (unlisted) for ${p.classification}`, received: "L (listed)",
    });
    segments[0]!.status = "review";
  }
  if (companyType?.note) notes.push(companyType.note);

  return { ...base, status: issues.length ? "review" : "valid", cin, suggestions: [] };
}
