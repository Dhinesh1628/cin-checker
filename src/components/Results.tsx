import { useMemo, useState, type RefObject } from "react";
import { Copy, Download, RefreshCw, Search } from "lucide-react";
import type { Result } from "../types/identifier";
import type { ResultActions } from "./ResultDetails";
import { ResultsSummary } from "./ResultsSummary";
import { ResultsTable } from "./ResultsTable";
import { Button } from "./ui";

const FILTERS = [
  { key: "all", label: "All", test: () => true },
  { key: "valid", label: "Valid", test: (r: Result) => r.status === "valid" },
  { key: "invalid", label: "Invalid", test: (r: Result) => r.status === "invalid" },
  { key: "review", label: "Needs review", test: (r: Result) => r.status === "review" },
  { key: "companies", label: "Companies", test: (r: Result) => r.type === "CIN" },
  { key: "llps", label: "LLPs", test: (r: Result) => r.type === "LLPIN" },
] as const;

const PAGE = 100;

interface Props extends ResultActions {
  results: Result[];
  stale: boolean;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onRefresh: () => void;
  onCopyAll: (shown: Result[]) => void;
  onDownload: (shown: Result[]) => void;
}

export function Results({ results, stale, headingRef, onRefresh, onCopyAll, onDownload, ...actions }: Props) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE);

  const shown = useMemo(() => {
    const { test } = FILTERS.find((f) => f.key === filter)!;
    const plain = (t: string) => t.toUpperCase().replace(/[\s-]/g, "");
    const q = plain(query);
    return results.filter((r) => test(r) && (!q || plain(r.identifier).includes(q)));
  }, [results, filter, query]);

  const narrowed = shown.length !== results.length;

  return (
    <section className="wrap animate-reveal pt-12" aria-labelledby="results-title">
      <h2 id="results-title" ref={headingRef} tabIndex={-1} className="scroll-mt-4 text-2xl font-semibold tracking-tight outline-none">Results</h2>
      <ResultsSummary results={results} />

      {stale && (
        <div className="animate-reveal mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md bg-warn-bg py-2 pr-2 pl-4 text-sm text-warn">
          The list above has changed since these results.
          <Button icon={<RefreshCw size={16} aria-hidden />} onClick={onRefresh}>Decode again</Button>
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex flex-wrap items-center gap-3 border-b border-line p-3 md:px-4">
          <div role="group" aria-label="Filter results" className="flex flex-wrap gap-1">
            {FILTERS.map((f) => {
              const n = results.filter(f.test).length;
              if (f.key === "review" && n === 0) return null;
              return (
                <button
                  key={f.key}
                  type="button"
                  aria-pressed={filter === f.key}
                  onClick={() => { setFilter(f.key); setLimit(PAGE); }}
                  className={`min-h-11 rounded-md px-3 text-sm transition-colors duration-150 sm:min-h-9 ${filter === f.key ? "bg-tint font-medium text-ink" : "text-muted hover:text-ink"}`}
                >
                  {f.label} <span className="ml-0.5 tabular-nums">{n}</span>
                </button>
              );
            })}
          </div>
          <div className="flex w-full flex-wrap gap-2 xl:ml-auto xl:w-auto">
            <label className="relative flex-1 basis-full sm:min-w-48 sm:basis-auto xl:flex-none">
              <span className="sr-only">Search identifiers</span>
              <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
                placeholder="Search identifiers"
                className="h-11 w-full rounded-md border border-control bg-surface pr-3 pl-9 text-base placeholder:text-muted sm:h-10 sm:text-sm"
              />
            </label>
            <Button className="max-sm:flex-1" icon={<Copy size={16} aria-hidden />} disabled={!shown.length} onClick={() => onCopyAll(shown)}>{narrowed ? "Copy shown" : "Copy all"}</Button>
            <Button className="max-sm:flex-1" icon={<Download size={16} aria-hidden />} disabled={!shown.length} onClick={() => onDownload(shown)}>CSV</Button>
          </div>
        </div>

        {shown.length > 0 ? (
          <ResultsTable results={shown.slice(0, limit)} initiallyOpen={results.length === 1 ? 0 : null} {...actions} />
        ) : (
          <div className="px-6 py-12 text-center">
            <p className="font-medium">
              {query ? "No identifiers match your search." : filter === "valid" ? "No valid identifiers in this list." : filter === "invalid" ? "Nothing failed. Every identifier is well formed." : filter === "llps" ? "No LLPINs in this list." : "No CINs in this list."}
            </p>
            <Button variant="ghost" className="mt-2" onClick={() => { setFilter("all"); setQuery(""); }}>Show all {results.length}</Button>
          </div>
        )}

        {shown.length > limit && (
          <div className="border-t border-line p-3 text-center">
            <Button variant="ghost" onClick={() => setLimit(limit + PAGE)}>Show {Math.min(PAGE, shown.length - limit)} more of {shown.length - limit} left</Button>
          </div>
        )}
      </div>
      <p className="mt-4 text-[13px] leading-5 text-muted">Valid means correctly formed. It doesn’t confirm that the company or LLP exists.</p>
    </section>
  );
}
