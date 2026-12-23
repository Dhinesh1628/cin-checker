import { Copy, Wand2 } from "lucide-react";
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

/** Shows what changed when a suggestion has the same length as what was typed. */
function Suggestion({ from, to }: { from: string; to: string }) {
  const same = from.length === to.length;
  return (
    <span className="font-mono font-medium break-all">
      {[...to].map((c, i) =>
        same && from[i] !== c ? <mark key={i} className="rounded-sm bg-ok-bg text-ok">{c}</mark> : c,
      )}
    </span>
  );
}

export function ResultDetails({ result: r, onApply, onCopyResult }: { result: Result } & Pick<ResultActions, "onApply" | "onCopyResult">) {
  const segments = r.segments.map((s) => ({ ...s, text: shorten(s.text) }));
  return (
    <div className="animate-reveal space-y-6">
      {r.suggestions.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md border border-line bg-surface p-4">
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-[13px] text-muted">{r.suggestions.length > 1 ? "Found on this line" : "Did you mean"}</p>
            <ul>
              {r.suggestions.slice(0, 5).map((s, i) => <li key={i}><Suggestion from={r.identifier} to={s} /></li>)}
              {r.suggestions.length > 5 && <li className="text-sm text-muted">and {r.suggestions.length - 5} more</li>}
            </ul>
          </div>
          <Button icon={<Wand2 size={16} aria-hidden />} onClick={() => onApply(r)}>
            {r.suggestions.length > 1 ? "Split into lines" : "Use this"}
          </Button>
        </div>
      )}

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

      {r.type === "CIN" && <CinAnatomy segments={segments} />}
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
