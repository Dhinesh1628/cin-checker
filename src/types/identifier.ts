export type IdentifierType = "CIN" | "LLPIN" | "UNKNOWN";

/**
 * valid    every segment passes
 * review   the format is right, but something needs a human look
 * invalid  at least one segment is wrong
 */
export type Status = "valid" | "review" | "invalid";

export type SegmentKey =
  | "listing" | "industry" | "state" | "year" | "classification" | "registration"
  | "series" | "serial"
  | "whole";

export interface Issue {
  segment: SegmentKey;
  severity: "error" | "review";
  message: string;
  expected: string;
  received: string;
}

export interface Segment {
  key: SegmentKey;
  label: string;
  /** Exactly what was typed. Empty when the segment is missing. */
  text: string;
  /** What the segment says, or null when it could not be read. */
  meaning: string | null;
  status: "ok" | "review" | "error";
}

export interface CinDetails {
  listing: "Listed" | "Unlisted";
  industryCode: string;
  stateCode: string;
  state: string;
  /** Set when the code belongs to one registrar office rather than a whole state. */
  registrar: string | null;
  year: number;
  classificationCode: string;
  /** Null when the code is not in our dictionary. */
  companyType: string | null;
  registrationNumber: string;
}

/** What a validator returns for one identifier. */
export interface Validation {
  type: IdentifierType;
  status: Status;
  /** Upper-cased and trimmed. Never restructured. */
  identifier: string;
  segments: Segment[];
  issues: Issue[];
  notes: string[];
  /** Present only when the CIN could be fully read. */
  cin: CinDetails | null;
  /** Offered to the user, never applied automatically. More than one means "split this line". */
  suggestions: string[];
}

export interface Result extends Validation {
  id: number;
  /** Line in the input box, counting blank lines. */
  line: number;
  /** The untouched line, used to check it has not changed before a fix is applied. */
  source: string;
  /** Line of the first identical identifier, if this is a repeat. */
  duplicateOf: number | null;
}
