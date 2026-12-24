import { useMemo, useRef, type KeyboardEvent, type RefObject } from "react";
import { ClipboardPaste, LoaderCircle, Lock, ScanText, X } from "lucide-react";
import type { Problem } from "../hooks/useIdentifierChecker";
import { countIdentifiers, MAX_BATCH, splitLines } from "../lib/identifierParser";
import type { Result, Status } from "../types/identifier";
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
  activeLine: number;
  onCaret: (position: number) => void;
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
    <section id="checker" className="wrap relative -mt-10 lg:-mt-12" aria-labelledby="checker-title">
      <div className="grid grid-cols-1 overflow-clip rounded-lg border border-line bg-surface shadow-[0_1px_2px_rgb(11_20_36/0.06),0_24px_48px_-24px_rgb(11_20_36/0.28)] lg:grid-cols-[minmax(0,1fr)_336px]">
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 px-4 pt-4 pb-3 md:px-6">
            <div className="flex-1 basis-72">
              <h2 id="checker-title" className="text-lg font-semibold tracking-tight">
                <label htmlFor="identifiers">Check company identifiers</label>
              </h2>
              <p id="input-help" className="text-sm text-muted">
                Paste one or multiple identifiers. Enter each CIN or LLPIN on a separate line.
              </p>
            </div>
            <div className="-mx-3 flex flex-wrap">
              <Button variant="ghost" className="px-3" icon={<ScanText size={16} aria-hidden />} onClick={p.onSample}>Try sample data</Button>
              <Button variant="ghost" className="px-3" icon={<ClipboardPaste size={16} aria-hidden />} onClick={p.onPaste}>Paste</Button>
            </div>
          </div>

          <div className="flex h-40 min-w-0 border-t border-line md:h-52 lg:h-auto lg:min-h-52 lg:flex-1">
            <div aria-hidden className="relative w-12 shrink-0 overflow-hidden border-r border-line bg-bg select-none md:w-16">
              <div ref={gutter} className="absolute inset-x-0 top-0 py-4 pr-3 text-right font-mono text-[13px] leading-7 text-muted md:pr-4">
                {Array.from({ length: lineCount }, (_, i) => {
                  const status = statusByLine.get(i + 1);
                  return <div key={i} className={status ? MARK[status] : i + 1 === p.activeLine && p.text ? "text-ink" : undefined}>{i + 1}</div>;
                })}
              </div>
            </div>
            <textarea
              id="identifiers"
              ref={p.inputRef}
              value={p.text}
              onChange={(e) => { p.onEdit(e.target.value); p.onCaret(e.target.selectionStart); }}
              onSelect={(e) => p.onCaret(e.currentTarget.selectionStart)}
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
              className="min-w-0 flex-1 resize-none bg-surface p-4 font-mono text-base leading-7 whitespace-pre outline-none placeholder:text-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent md:px-5"
            />
          </div>
        </div>

        <div className="flex flex-col border-line p-4 max-lg:border-t md:px-6 lg:border-l lg:py-5">
          <div className="flex items-end justify-between gap-4 text-[13px] leading-5 text-muted tabular-nums max-sm:hidden lg:mb-auto">
            <p className="flex items-end gap-3">
              <span className={`text-4xl leading-9 font-medium tracking-tight ${over ? "text-bad" : "text-ink"}`}>{number.format(found)}</span>
              <span className={over ? "text-bad" : ""}>{found === 1 ? "identifier" : "identifiers"}<br />of {MAX_BATCH} allowed</span>
            </p>
            <p className="text-right">{number.format(p.text.length)}<br />characters</p>
          </div>

          <div id="input-problem" role="alert" className="text-sm text-bad">
            {p.problem?.kind === "empty" && (
              <p className="animate-reveal mb-3 sm:mt-4">Add at least one CIN or LLPIN first, or try the sample data.</p>
            )}
            {p.problem?.kind === "limit" && (
              <div className="animate-reveal mb-3 sm:mt-4">
                <p>That is {number.format(p.problem.found)} identifiers. One batch can hold {MAX_BATCH}, so nothing was checked.</p>
                <Button className="mt-3" onClick={p.onKeepFirstBatch}>Keep the first {MAX_BATCH}</Button>
              </div>
            )}
          </div>

          <div className="flex gap-2 sm:mt-4 lg:flex-col">
            <Button
              variant="primary"
              className="min-h-12 text-[15px] max-lg:flex-1 sm:min-h-12"
              onClick={p.onDecode}
              aria-disabled={p.busy}
              icon={p.busy ? <LoaderCircle size={16} className="animate-spin" aria-hidden /> : undefined}
            >
              {p.busy ? "Decoding…" : "Decode identifiers"}
            </Button>
            <Button variant="ghost" className="max-lg:min-h-12" icon={<X size={16} aria-hidden />} onClick={p.onClear} disabled={!p.text && !p.results}>Clear all</Button>
          </div>
          <p className="mt-3 flex items-start gap-2 text-[13px] leading-5 text-muted lg:border-t lg:border-line lg:pt-3">
            <Lock size={14} className="mt-[3px] shrink-0" aria-hidden />
            Your identifiers are processed locally in your browser. No account required.
          </p>
        </div>
      </div>
    </section>
  );
}
