import type { Segment } from "../types/identifier";

const BAR: Record<Segment["status"], string> = { ok: "bg-accent", review: "bg-warn", error: "bg-bad" };
const TEXT: Record<Segment["status"], string> = { ok: "", review: "text-warn", error: "text-bad" };
const PROBLEM: Record<Segment["status"], string> = { ok: "", review: "Needs review", error: "Not valid" };

/**
 * An identifier cut into its segments, each with its meaning underneath.
 * Columns are sized by character count, so the number still reads as one number.
 */
export function Anatomy({ segments }: { segments: Segment[] }) {
  const columns = segments.map((s) => `minmax(max-content, ${Math.max(s.text.length, 3)}fr)`).join(" ");
  return (
    <ol className="max-lg:divide-y max-lg:divide-line lg:grid lg:gap-x-3" style={{ gridTemplateColumns: columns }}>
      {segments.map((s) => (
        <li key={s.key} className="max-lg:grid max-lg:grid-cols-[104px_1fr] max-lg:items-center max-lg:gap-x-3 max-lg:py-3">
          <div className="min-w-0">
            <span className={`block font-mono text-xl leading-7 md:text-2xl lg:text-[30px] lg:leading-9 ${TEXT[s.status]} ${s.key === "whole" ? "text-base break-all md:text-base" : ""}`}>
              {s.text || <span className="text-base">missing</span>}
            </span>
            <span className={`mt-1.5 block h-[3px] ${BAR[s.status]} ${s.status === "ok" ? "opacity-80" : ""}`} aria-hidden />
          </div>
          <div className="text-[13px] leading-5 lg:mt-3">
            <span className="block text-muted">{s.label}</span>
            <span className={`block max-w-[22ch] font-medium max-lg:max-w-none ${TEXT[s.status]}`}>{s.meaning ?? PROBLEM[s.status]}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}
