import { Copy } from "lucide-react";
import { CIN_LENGTH } from "../lib/cinValidator";
import type { Result } from "../types/identifier";
import { CinAnatomy } from "./CinAnatomy";
import { LlpinAnatomy } from "./LlpinAnatomy";
import { Button } from "./ui";

export interface ResultActions {
  onCopyId: (r: Result) => void;
  onCopyResult: (r: Result) => void;
  onApply: (r: Result) => void;
}

const SEGMENT_NAME: Record<string, string> = {
  whole: "Whole identifier", listing: "Listing, character 1", industry: "Industry code, characters 2–6",
  state: "State, characters 7–8", year: "Year, characters 9–12", classification: "Company type, characters 13–15",
  registration: "Registration number, characters 16–21", series: "Letters, characters 1–3", serial: "Digits, characters 4–7",
};

const shorten = (text: string) => (text.length > 80 ? `${text.slice(0, 80)}…` : text);

export function ResultDetails({ result: r, onCopyResult }: { result: Result } & Pick<ResultActions, "onCopyResult">) {
  const segments = r.segments.map((s) => ({ ...s, text: shorten(s.text) }));
  // Positions only hold when the number is the right length.
  const positions = r.segments.reduce((n, s) => n + s.text.length, 0) === CIN_LENGTH;
  return (
    <div className="animate-reveal space-y-6">
      {r.issues.length > 0 && (
        <ul className="space-y-4">
          {r.issues.map((issue, i) => (
            <li key={i} className={`border-l-2 pl-4 ${issue.severity === "error" ? "border-bad" : "border-warn"}`}>
              <p className="font-medium">{issue.message}</p>
              <dl className="mt-1 grid gap-x-8 gap-y-1 text-[13px] leading-5 sm:grid-cols-[auto_auto_1fr] sm:justify-start">
                <div className="max-sm:grid max-sm:grid-cols-[72px_1fr]"><dt className="text-muted">Where</dt><dd>{SEGMENT_NAME[issue.segment]}</dd></div>
                <div className="max-sm:grid max-sm:grid-cols-[72px_1fr]"><dt className="text-muted">Expected</dt><dd>{issue.expected}</dd></div>
                <div className="min-w-0 max-sm:grid max-sm:grid-cols-[72px_1fr]"><dt className="text-muted">Received</dt><dd className="font-mono break-all">{shorten(issue.received)}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      )}

      {r.type === "CIN" && <CinAnatomy segments={segments} positions={positions} />}
      {r.type === "LLPIN" && <LlpinAnatomy segments={segments} />}

      {(r.notes.length > 0 || r.duplicateOf !== null) && (
        <ul className="space-y-1 text-sm">
          {r.duplicateOf !== null && <li>This is a repeat of line {r.duplicateOf}.</li>}
          {r.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}

      {r.type !== "UNKNOWN" && (
        <Button icon={<Copy size={16} aria-hidden />} onClick={() => onCopyResult(r)}>Copy decoded result</Button>
      )}
    </div>
  );
}
