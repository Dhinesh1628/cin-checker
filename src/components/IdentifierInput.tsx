import { useMemo, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { ClipboardPaste, LoaderCircle, Lock, ScanText, X } from "lucide-react";
import type { Problem } from "../hooks/useIdentifierChecker";
import { countIdentifiers, MAX_BATCH, splitLines } from "../lib/identifierParser";
import type { Result, Status } from "../types/identifier";
import { LiveReading } from "./LiveReading";
import { Button } from "./ui";

const PLACEHOLDER = "L17110MH1973PLC019786\nU72900KA2020PTC134567\nAAB-4321";
const MAX_GUTTER = 3000;

const MARK: Record<Status, string> = {
  valid: "text-ok",
  review: "font-semibold text-warn",
  invalid: "font-semibold text-bad",
};

interface Props {
  text: string;
  results: Result[] | null;
  stale: boolean;
  problem: Problem | null;
  busy: boolean;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onEdit: (text: string) => void;
  onDecode: () => void;
  onClear: () => void;
  onSample: () => void;
  onPaste: () => void;
  onKeepFirstBatch: () => void;
}

export function IdentifierInput(p: Props) {
  const gutter = useRef<HTMLDivElement>(null);
  const found = useMemo(() => countIdentifiers(p.text), [p.text]);
  const lineCount = useMemo(() => Math.min(splitLines(p.text).length, MAX_GUTTER), [p.text]);
  // The line the cursor is on is the one read out beside the box.
  const [caret, setCaret] = useState(0);
  const lines = useMemo(() => splitLines(p.text), [p.text]);
  const active = Math.min(splitLines(p.text.slice(0, caret)).length, lines.length);
  const statusByLine = useMemo(
    () => new Map(p.stale ? [] : (p.results ?? []).map((r) => [r.line, r.status])),
    [p.results, p.stale],
  );

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      p.onDecode();
    }
  };

  const number = new Intl.NumberFormat("en-IN");
  const over = found > MAX_BATCH;

  return (
    <section id="checker" className="wrap" aria-labelledby="checker-title">
      <div className="rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgb(21_25_34/0.04),0_8px_24px_-12px_rgb(21_25_34/0.10)]">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-4 py-3 md:px-6 md:py-4">
          <div>
            <h2 id="checker-title" className="text-xl font-semibold tracking-tight">
              <label htmlFor="identifiers">Check company identifiers</label>
            </h2>
            <p id="input-help" className="mt-1 text-sm text-muted">
              Paste one or multiple identifiers. Enter each CIN or LLPIN on a separate line.
            </p>
          </div>
          <div className="-mx-2 flex flex-wrap gap-1">
            <Button variant="ghost" className="px-3" icon={<ScanText size={16} aria-hidden />} onClick={p.onSample}>Try sample data</Button>
            <Button variant="ghost" className="px-3" icon={<ClipboardPaste size={16} aria-hidden />} onClick={p.onPaste}>Paste</Button>
          </div>
        </div>

        <div className="grid border-y border-line lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="flex h-44 min-w-0 md:h-52 lg:h-[372px]">
          <div aria-hidden className="w-12 shrink-0 overflow-hidden border-r border-line bg-bg select-none md:w-14">
            <div ref={gutter} className="py-4 pr-3 text-right font-mono text-[13px] leading-7 text-muted">
              {Array.from({ length: lineCount }, (_, i) => {
                const status = statusByLine.get(i + 1);
                return <div key={i} className={status ? MARK[status] : i + 1 === active && p.text ? "text-ink" : undefined}>{i + 1}</div>;
              })}
            </div>
          </div>
          <textarea
            id="identifiers"
            ref={p.inputRef}
            value={p.text}
            onChange={(e) => { p.onEdit(e.target.value); setCaret(e.target.selectionStart); }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            onScroll={(e) => {
              if (gutter.current) gutter.current.style.transform = `translateY(${-e.currentTarget.scrollTop}px)`;
            }}
            placeholder={PLACEHOLDER}
            wrap="off"
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            aria-describedby="input-help input-problem"
            aria-invalid={p.problem !== null}
            className="min-w-0 flex-1 resize-none bg-surface p-4 font-mono text-base leading-7 whitespace-pre outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
          />
        </div>
        <div className="overflow-y-auto border-line bg-bg max-lg:border-t lg:h-[372px] lg:border-l">
          <LiveReading line={lines[active - 1] ?? ""} lineNumber={active} />
        </div>
        </div>

        <div className="flex min-h-10 items-center justify-between gap-4 border-b border-line px-4 text-[13px] max-sm:hidden text-muted tabular-nums md:px-6">
          <span className={over ? "font-medium text-bad" : ""}>
            {number.format(found)} {found === 1 ? "identifier" : "identifiers"} <span className="max-sm:hidden">of {MAX_BATCH} allowed</span>
          </span>
          <span>{number.format(p.text.length)} characters</span>
        </div>

        <div className="p-4 md:px-6">
          <div id="input-problem" role="alert">
            {p.problem?.kind === "empty" && (
              <p className="animate-reveal mb-4 text-sm text-bad">Add at least one CIN or LLPIN first, or try the sample data.</p>
            )}
            {p.problem?.kind === "limit" && (
              <div className="animate-reveal mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-bad">
                <p>That is {number.format(p.problem.found)} identifiers. One batch can hold {MAX_BATCH}, so nothing was checked.</p>
                <Button onClick={p.onKeepFirstBatch}>Keep the first {MAX_BATCH}</Button>
              </div>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              className="max-sm:flex-1 sm:px-6"
              onClick={p.onDecode}
              aria-disabled={p.busy}
              icon={p.busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : undefined}
            >
              {p.busy ? "Decoding…" : "Decode identifiers"}
            </Button>
            <Button variant="ghost" icon={<X size={16} aria-hidden />} onClick={p.onClear} disabled={!p.text && !p.results}>Clear all</Button>
            <p className="flex items-start gap-2 text-[13px] leading-5 text-muted max-lg:mt-2 max-lg:w-full lg:ml-auto">
              <Lock size={14} className="mt-[3px] shrink-0" aria-hidden />
              Your identifiers are processed locally in your browser. No account required.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
