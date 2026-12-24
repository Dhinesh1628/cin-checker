import type { Result } from "../types/identifier";

export const FILTERS = [
  { key: "all", label: "Total", tone: "", test: () => true },
  { key: "valid", label: "Valid", tone: "text-ok", test: (r: Result) => r.status === "valid" },
  { key: "invalid", label: "Invalid", tone: "text-bad", test: (r: Result) => r.status === "invalid" },
  { key: "review", label: "Needs review", tone: "text-warn", test: (r: Result) => r.status === "review" },
  { key: "companies", label: "Companies", tone: "", test: (r: Result) => r.type === "CIN" },
  { key: "llps", label: "LLPs", tone: "", test: (r: Result) => r.type === "LLPIN" },
] as const;

export type FilterKey = (typeof FILTERS)[number]["key"];

function describe(results: Result[]): string {
  const n = (status: Result["status"]) => results.filter((r) => r.status === status).length;
  const [valid, review, invalid] = [n("valid"), n("review"), n("invalid")];
  if (invalid === results.length) return results.length === 1 ? "This identifier is not valid." : "None of these identifiers are valid.";
  if (valid === results.length) return results.length === 1 ? "This identifier is correctly formed." : `All ${results.length} identifiers are correctly formed.`;
  return [
    `${valid} of ${results.length} passed`,
    invalid ? `${invalid} failed` : "",
    review ? `${review} ${review === 1 ? "needs" : "need"} review` : "",
  ].filter(Boolean).join(", ") + ".";
}

/** How the list splits, as one bar. The sentence above says the same in words. */
function Split({ results }: { results: Result[] }) {
  const parts = [
    { status: "valid", tone: "bg-ok" },
    { status: "invalid", tone: "bg-bad" },
    { status: "review", tone: "bg-warn-fill" },
  ].map((p) => ({ ...p, n: results.filter((r) => r.status === p.status).length })).filter((p) => p.n);
  return (
    <div className="mt-5 flex h-1.5 gap-0.5" aria-hidden>
      {parts.map((p) => <span key={p.status} className={`min-w-1 first:rounded-l-sm last:rounded-r-sm ${p.tone}`} style={{ flexGrow: p.n }} />)}
    </div>
  );
}

interface Props {
  results: Result[];
  filter: FilterKey;
  onFilter: (key: FilterKey) => void;
}

/** The counts are also the filters, so each number appears once. */
export function ResultsSummary({ results, filter, onFilter }: Props) {
  const stats = FILTERS.map((f) => ({ ...f, value: results.filter(f.test).length })).filter((f) => f.key !== "review" || f.value > 0);
  return (
    <>
      <p className="mt-2 text-muted md:text-base" role="status">{describe(results)}</p>
      <Split results={results} />
      <div role="group" aria-label="Filter results" className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-t-lg border border-line bg-line lg:flex">
        {stats.map((s, i) => {
          const on = filter === s.key;
          return (
            <button
              key={s.key}
              type="button"
              aria-pressed={on}
              disabled={s.value === 0}
              onClick={() => onFilter(on ? "all" : s.key)}
              className={`relative flex-1 px-3 py-3 text-left sm:px-4 lg:py-4 -outline-offset-2 transition-colors duration-150 lg:px-6 ${on ? "bg-tint" : "bg-surface enabled:hover:bg-bg"} ${stats.length === 5 && i === 4 ? "max-lg:col-span-2" : ""}`}
            >
              <span className={`block text-[13px] leading-5 ${on ? "font-medium" : "text-muted"}`}>{s.label}</span>
              <span className={`block text-[28px] leading-9 font-medium tracking-tight tabular-nums lg:text-4xl lg:leading-[44px] ${s.value ? s.tone : "text-muted"}`}>{s.value}</span>
              {on && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-accent" aria-hidden />}
            </button>
          );
        })}
      </div>
    </>
  );
}
