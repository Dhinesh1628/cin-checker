import { useMemo, type CSSProperties } from "react";
import { LLPIN_LIMITS } from "../lib/llpinValidator";
import { readLive, type LiveSegment } from "../lib/liveReading";
import { StatusBadge } from "./ui";

const EXAMPLE = "L17110MH1973PLC019786";
/** Wider than this and the parts would be too small to read, so the text is shown whole. */
const MAX_UNITS = 34;

const BAR: Record<LiveSegment["status"], string> = { ok: "bg-accent", review: "bg-warn", error: "bg-bad", pending: "bg-line" };
const TONE: Record<LiveSegment["status"], string> = { ok: "", review: "text-warn", error: "text-bad", pending: "" };

function describe(s: LiveSegment): string | null {
  if (s.status === "ok" && s.key === "year") return `Incorporated in ${s.text}`;
  if (s.status === "ok" && s.key === "industry") return "Business activity";
  return s.meaning;
}

/** Small screens get one line instead of six columns. */
function summary(segments: LiveSegment[]): { text: string; tone: string } {
  const problem = segments.find((s) => s.status === "error" || s.status === "review");
  if (problem) return { text: problem.meaning ?? "", tone: TONE[problem.status] };
  if (segments[1]?.key === "serial" && segments[1].status === "ok") return { text: "Limited liability partnership", tone: "" };
  const text = segments
    .filter((s) => s.status === "ok" && ["listing", "state", "year", "classification"].includes(s.key))
    .map((s) => (s.key === "year" ? s.text : s.meaning))
    .join(", ");
  return { text, tone: "" };
}

/**
 * The number on the cursor's line, large, cut into its parts as it is typed.
 * Shows an example until there is something to read.
 */
export function Readout({ line, lineNumber }: { line: string; lineNumber: number }) {
  const typed = useMemo(() => readLive(line), [line]);
  const isExample = typed.kind === "empty";
  const reading = useMemo(() => (isExample ? readLive(EXAMPLE) : typed), [isExample, typed]);
  if (reading.kind === "empty") return null;

  const result = reading.kind === "checked" ? reading.result : null;
  const isLlpin = (result?.type ?? (reading.kind === "typing" ? reading.type : null)) === "LLPIN";
  // One unit is one character. The hyphen in an LLPIN takes one too.
  const units = reading.segments.map((s) => Math.max(s.text.length, s.length, 2) + (isLlpin && s.key === "serial" ? 1 : 0));
  const total = units.reduce((a, b) => a + b, 0);
  const whole = reading.segments[0]?.key === "whole" || total > MAX_UNITS;
  // Problems with the whole number, such as its length, belong to no single part.
  const general = result?.issues.filter((i) => i.segment === "whole") ?? [];
  const brief = general[0] ? { text: general[0].message, tone: "text-bad" } : summary(reading.segments);

  return (
    <section aria-label="Live reading" className="@container">
      <div className="flex min-h-7 flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
        <span>{isExample ? "Example" : `Line ${lineNumber}`}</span>
        {!isExample && (result
          ? <StatusBadge status={result.status} />
          : reading.kind === "typing" && <span className="tabular-nums">{reading.typed} of {reading.total} characters</span>)}
        {!whole && general.map((i) => <span key={i.message} className="text-bad max-lg:hidden">{i.message}</span>)}
      </div>

      <div className="mt-2 min-h-[96px] max-[359px]:min-h-[112px] md:min-h-[104px] lg:mt-3 relative lg:min-h-[208px]">
        {whole ? (
          <>
            <p className="truncate font-mono text-2xl leading-10 lg:text-5xl lg:leading-[1.4]">{result?.identifier.slice(0, 80)}</p>
            <div className="mt-2 max-w-[80ch] text-sm">
              {general.map((i) => <p key={i.message} className={`text-bad ${result?.notes.length ? "max-lg:hidden" : ""}`}>{i.message}</p>)}
              {result?.type === "UNKNOWN" && result.notes.map((n) => <p key={n} className="text-muted lg:mt-1">{n}</p>)}
            </div>
          </>
        ) : (
          <>
            <ol
              className="grid gap-x-[3px] [--gaps:15px] lg:gap-x-3 lg:[--gaps:60px]"
              style={{
                "--unit": `calc((100cqw - var(--gaps)) / ${Math.max(total, 22)})`,
                gridTemplateColumns: units.map((u) => `calc(var(--unit) * ${u})`).join(" "),
              } as CSSProperties}
            >
              {reading.segments.map((s, i) => (
                <li key={s.key} className="animate-rise min-w-0" style={{ animationDelay: `${i * 40}ms` }}>
                  <span className={`block font-mono leading-[1.3] tracking-normal whitespace-nowrap transition-colors duration-150 ${TONE[s.status]}`} style={{ fontSize: "min(76px, calc(var(--unit) / 0.605))" }}>
                    {isLlpin && s.key === "serial" && <span className="text-control">-</span>}
                    {s.text}
                    <span className="text-control" aria-hidden>{"·".repeat(Math.max(0, s.length - s.text.length))}</span>
                  </span>
                  <span className={`block h-[3px] transition-colors duration-200 lg:mt-1 lg:h-1 ${BAR[s.status]}`} aria-hidden />
                  <span className="mt-3 hidden pr-1 text-sm leading-5 lg:block">
                    <span className="block text-muted">{s.label}</span>
                    <span className={`block font-medium ${TONE[s.status]}`}>{describe(s)}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className={`mt-3 text-sm leading-5 lg:hidden ${brief.tone}`}>{brief.text}</p>
            {isLlpin && result?.status === "valid" && <p className="absolute top-6 left-1/2 hidden max-w-[46ch] text-base text-muted lg:block">{LLPIN_LIMITS}</p>}
          </>
        )}
      </div>
    </section>
  );
}
