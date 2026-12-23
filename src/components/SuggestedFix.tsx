import { Wand2 } from "lucide-react";
import type { Result } from "../types/identifier";

/** Marks the characters that change, when nothing was added or removed. */
function Corrected({ from, to }: { from: string; to: string }) {
  const same = from.length === to.length;
  return (
    <span className="font-mono font-medium break-all">
      {[...to].map((c, i) =>
        same && from[i] !== c ? <mark key={i} className="rounded-sm bg-ok-bg text-ok">{c}</mark> : c,
      )}
    </span>
  );
}

/** Sits in the row itself, so a fix is one click away. */
export function SuggestedFix({ result: r, onApply }: { result: Result; onApply: (r: Result) => void }) {
  const only = r.suggestions.length === 1 ? r.suggestions[0] : undefined;
  return (
    <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span>
        <span className="text-muted">{only ? "Did you mean " : `Found ${r.suggestions.length} identifiers on this line`}</span>
        {only && <Corrected from={r.identifier} to={only} />}
      </span>
      <button
        type="button"
        onClick={() => onApply(r)}
        aria-label={only ? `Use ${only}` : `Split line ${r.line} into ${r.suggestions.length} lines`}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-md border border-line bg-surface px-3 text-[13px] font-medium transition-colors duration-150 hover:border-control lg:min-h-8"
      >
        <Wand2 size={14} aria-hidden />
        {only ? "Use this" : "Split into lines"}
      </button>
    </span>
  );
}
