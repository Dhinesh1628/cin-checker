import type { Result, Status } from "../types/identifier";

export const STATUS_LABEL: Readonly<Record<Status, string>> = { valid: "Valid", review: "Needs review", invalid: "Invalid" };

export const COLUMNS = [
  "Identifier", "Identifier Type", "Validation Status", "Listing Status", "Industry Code", "State",
  "Incorporation Year", "Company Type", "Registration Number", "Validation Errors",
] as const;

/** One result as ten plain values, in the order of COLUMNS. */
export function toRow(r: Result): string[] {
  const validLlp = r.type === "LLPIN" && r.status === "valid";
  const forLlp = (text: string) => (validLlp ? text : "");
  const c = r.cin;
  return [
    r.identifier,
    r.type === "UNKNOWN" ? "Unrecognised" : r.type,
    STATUS_LABEL[r.status],
    c?.listing ?? forLlp("Not applicable"),
    c?.industryCode ?? forLlp("Not encoded in LLPIN"),
    c ? (c.registrar ? `${c.state} (${c.registrar} registrar)` : c.state) : forLlp("Not encoded in LLPIN"),
    c ? String(c.year) : forLlp("Not encoded in LLPIN"),
    c ? c.companyType ?? `Unrecognised (${c.classificationCode})` : forLlp("Not applicable"),
    c?.registrationNumber ?? forLlp("Not encoded in LLPIN"),
    r.issues.map((i) => i.message).join(" "),
  ];
}

/**
 * Spreadsheets run a cell that starts with = + - or @ as a formula, even after
 * leading spaces. A quote mark in front makes it plain text.
 */
export function defuse(value: string): string {
  const flat = value.replace(/[\t\r\n]+/g, " ");
  return /^[\s\u0000-\u001F]*[=+\-@＝＋－＠]/.test(flat) ? `'${flat}` : flat;
}

const quote = (value: string): string => `"${defuse(value).replaceAll('"', '""')}"`;

export const toCsv = (results: readonly Result[]): string =>
  [[...COLUMNS], ...results.map(toRow)].map((row) => row.map(quote).join(",")).join("\r\n");

/** Tab-separated, so it pastes into a spreadsheet as columns. */
export const toTsv = (results: readonly Result[]): string =>
  [[...COLUMNS], ...results.map(toRow)].map((row) => row.map(defuse).join("\t")).join("\n");

/** One result as readable lines, for pasting into an email or a note. */
export const toText = (r: Result): string =>
  toRow(r).map((value, i) => [COLUMNS[i], value] as const).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");

export function downloadCsv(results: readonly Result[]): void {
  // The byte order mark tells Excel the file is UTF-8.
  const url = URL.createObjectURL(new Blob(["\uFEFF", toCsv(results)], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "cin-checker-results.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
