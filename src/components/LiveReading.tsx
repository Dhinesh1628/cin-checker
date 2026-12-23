import { useMemo } from "react";
import { LLPIN_LIMITS } from "../lib/llpinValidator";
import { readLive, type LiveSegment } from "../lib/liveReading";
import { StatusBadge } from "./ui";

const EXAMPLE = "L17110MH1973PLC019786";

const BAR: Record<LiveSegment["status"], string> = { ok: "bg-accent", review: "bg-warn", error: "bg-bad", pending: "bg-line" };
const TONE: Record<LiveSegment["status"], string> = { ok: "", review: "text-warn", error: "text-bad", pending: "" };

/** The number in one piece, with a bar under each part. Missing characters show as dots. */
function Spelled({ segments, hyphen }: { segments: LiveSegment[]; hyphen: boolean }) {
  return (
    <div className="flex gap-[3px] font-mono text-[clamp(17px,5vw,26px)] leading-8 font-medium lg:text-[clamp(20px,2vw,26px)]" aria-hidden>
      {segments.map((s, i) => (
        <span key={s.key} className="flex">
          {hyphen && i === 1 && <span className="px-0.5 text-muted">-</span>}
          <span className={TONE[s.status]}>
            {s.text}
            <span className="text-control">{"·".repeat(Math.max(0, s.length - s.text.length))}</span>
            <span className={`mt-1 block h-[3px] rounded-full transition-colors duration-150 ${BAR[s.status]}`} />
          </span>
        </span>
      ))}
    </div>
  );
}

interface Props { line: string; lineNumber: number }

/** Reads the line the cursor is on, as it is typed. Shows an example until there is something to read. */
export function LiveReading({ line, lineNumber }: Props) {
  const typed = useMemo(() => readLive(line), [line]);
  const isExample = typed.kind === "empty";
  const reading = useMemo(() => (isExample ? readLive(EXAMPLE) : typed), [isExample, typed]);
  if (reading.kind === "empty") return null;

  const result = reading.kind === "checked" ? reading.result : null;
  const isLlpin = (result?.type ?? (reading.kind === "typing" ? reading.type : null)) === "LLPIN";
  const unreadable = reading.segments[0]?.key === "whole";
  // Problems with the whole number (such as its length) have no segment to sit beside.
  const general = result?.issues.filter((i) => i.segment === "whole") ?? [];

  return (
    <div className="flex flex-col p-4 md:px-6 md:py-5">
      <div className="flex min-h-6 items-center justify-between gap-4 text-[13px] text-muted">
        <span>{isExample ? "Example" : `Line ${lineNumber}`}</span>
        {!isExample && (result
          ? <StatusBadge status={result.status} />
          : reading.kind === "typing" && <span className="tabular-nums">{reading.typed} of {reading.total} characters</span>)}
      </div>

      {!unreadable && <div className="mt-3"><Spelled segments={reading.segments} hyphen={isLlpin} /></div>}

      {general.length > 0 && (
        <div className="mt-3 text-sm">
          {general.map((i) => <p key={i.message} className="font-medium">{i.message}</p>)}
          {result?.type === "UNKNOWN" && result.notes.map((n) => <p key={n} className="mt-1 text-muted">{n}</p>)}
        </div>
      )}

      {!unreadable && (
        <dl className="mt-4 divide-y divide-line text-sm max-lg:hidden">
          {reading.segments.map((s) => (
            <div key={s.key} className="grid grid-cols-[136px_1fr] gap-3 py-1.5">
              <dt className="text-muted">{s.label}</dt>
              <dd className={`${TONE[s.status]} ${s.status === "pending" ? "text-muted" : "font-medium"}`}>
                {s.status === "pending" ? "Waiting" : s.key === "year" || s.key === "registration" || s.key === "industry" ? (s.status === "ok" ? s.text : s.meaning) : s.meaning ?? "Missing"}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {!unreadable && !general.length && <Sentence segments={reading.segments} />}
      {isLlpin && result?.status === "valid" && <p className="mt-3 text-sm text-muted">{LLPIN_LIMITS}</p>}
    </div>
  );
}

/** Small screens get one line instead of six rows, so the button stays close. */
function Sentence({ segments }: { segments: LiveSegment[] }) {
  const problem = segments.find((s) => s.status === "error" || s.status === "review");
  const words = segments
    .filter((s) => s.status === "ok" && ["listing", "state", "year", "classification"].includes(s.key))
    .map((s) => (s.key === "year" ? s.text : s.meaning));
  return (
    <p className={`mt-3 min-h-5 text-sm leading-5 lg:hidden ${problem ? TONE[problem.status] : ""}`}>
      {problem ? problem.meaning : words.join(", ")}
    </p>
  );
}
