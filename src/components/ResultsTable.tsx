import { Fragment, useState, type MouseEvent } from "react";
import { ChevronDown, Copy } from "lucide-react";
import { useMediaQuery } from "../hooks/useMediaQuery";
import type { Result, Segment } from "../types/identifier";
import { ResultDetails, type ResultActions } from "./ResultDetails";
import { SuggestedFix } from "./SuggestedFix";
import { IconButton, StatusBadge } from "./ui";

const TONE: Record<Segment["status"], string> = {
  ok: "",
  review: "text-warn underline decoration-2 underline-offset-4",
  error: "text-bad underline decoration-2 underline-offset-4",
};

/** The identifier as typed, with any bad segment underlined. */
function Identifier({ r }: { r: Result }) {
  const text = r.segments.map((s) => s.text).join("");
  if (text !== r.identifier.replace(/-/g, "") || r.type === "UNKNOWN") {
    const short = r.identifier.length > 48 ? `${r.identifier.slice(0, 48)}…` : r.identifier;
    return <span className={`font-mono font-medium break-all max-[359px]:text-[13px] ${r.status === "invalid" ? TONE.error : ""}`}>{short}</span>;
  }
  const hyphen = r.type === "LLPIN" && r.identifier.includes("-");
  return (
    <span className="font-mono font-medium break-all max-[359px]:text-[13px]">
      {r.segments.map((s, i) => (
        <Fragment key={s.key}>
          {hyphen && i === 1 && "-"}
          <span className={TONE[s.status]}>{s.text}</span>
        </Fragment>
      ))}
    </span>
  );
}

const ENTITY = { CIN: "Company", LLPIN: "LLP", UNKNOWN: "Unrecognised" } as const;

interface Cell { label: string; value: string; detail?: string; quiet?: boolean }

/** The four decoded facts. Null when the identifier is invalid and has none. */
function facts(r: Result): Cell[] | null {
  if (r.type === "LLPIN" && r.status === "valid") {
    return [
      { label: "Listing status", value: "Not applicable", quiet: true },
      { label: "State", value: "Not encoded", quiet: true },
      { label: "Incorporation year", value: "Not encoded", quiet: true },
      { label: "Company type", value: "Not applicable", quiet: true },
    ];
  }
  if (!r.cin) return null;
  return [
    { label: "Listing status", value: r.cin.listing },
    { label: "State", value: r.cin.state, detail: r.cin.registrar ? `${r.cin.registrar} registrar` : undefined },
    { label: "Incorporation year", value: String(r.cin.year) },
    r.cin.companyType
      ? { label: "Company type", value: r.cin.companyType }
      : { label: "Company type", value: `Unrecognised code ${r.cin.classificationCode}`, quiet: true },
  ];
}

function Reason({ r }: { r: Result }) {
  const more = r.issues.length - 1;
  return (
    <span className="text-ink">
      {r.issues[0]?.message}
      {more > 0 && <span className="text-muted"> And {more} more {more === 1 ? "issue" : "issues"}.</span>}
    </span>
  );
}

/** The table has a line column, so only a repeat needs a note there. */
function RepeatNote({ r }: { r: Result }) {
  return r.duplicateOf === null ? null : <span className="block text-[13px] leading-5 text-muted">Repeats line {r.duplicateOf}</span>;
}

function LineNote({ r }: { r: Result }) {
  return <span className="text-[13px] text-muted">Line {r.line}{r.duplicateOf !== null && `, repeats line ${r.duplicateOf}`}</span>;
}

interface Props extends ResultActions {
  results: Result[];
  /** Opened at the start, so a single result needs no click. */
  initiallyOpen: number | null;
}

export function ResultsTable({ results, initiallyOpen, ...actions }: Props) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set(initiallyOpen === null ? [] : [initiallyOpen]));
  const wide = useMediaQuery("(min-width: 1024px)");

  const toggle = (id: number) =>
    setOpen((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  // The whole row opens, except when someone is selecting text or using a button in it.
  const onRowClick = (id: number) => (e: MouseEvent) => {
    if ((e.target as Element).closest("button, a") || getSelection()?.toString()) return;
    toggle(id);
  };

  const buttons = (r: Result) => (
    <div className="flex justify-end">
      <IconButton label={`Copy ${r.identifier.slice(0, 40)}`} onClick={() => actions.onCopyId(r)}><Copy size={16} aria-hidden /></IconButton>
      <IconButton
        label={`${open.has(r.id) ? "Hide" : "Show"} details for ${r.identifier.slice(0, 40)}`}
        data-line={r.line}
        aria-expanded={open.has(r.id)}
        onClick={() => toggle(r.id)}
      >
        <ChevronDown size={18} aria-hidden className={`transition-transform duration-150 ${open.has(r.id) ? "rotate-180" : ""}`} />
      </IconButton>
    </div>
  );

  if (!wide) {
    return (
      <ul className="divide-y divide-line">
        {results.map((r) => {
          const cells = facts(r);
          return (
            <li key={r.id} className="px-4 py-4">
              <div onClick={onRowClick(r.id)}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0"><Identifier r={r} /></div>
                  <div className="-mt-2 -mr-2">{buttons(r)}</div>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-sm"><StatusBadge status={r.status} />{ENTITY[r.type]}<LineNote r={r} /></div>
                {r.type === "LLPIN" && r.status === "valid" ? (
                  <p className="mt-3 text-sm text-muted">Listing and company type don’t apply. State and year are not encoded in an LLPIN.</p>
                ) : cells ? (
                  <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                    {cells.map((c) => (
                      <div key={c.label}>
                        <dt className="text-[13px] leading-5 text-muted">{c.label}</dt>
                        <dd className={c.quiet ? "text-muted" : ""}>{c.value}{c.detail && <span className="block text-[13px] leading-5 text-muted">{c.detail}</span>}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <p className="mt-3 text-sm"><Reason r={r} /></p>
                )}
                {r.suggestions.length > 0 && <div className="text-sm"><SuggestedFix result={r} onApply={actions.onApply} /></div>}
              </div>
              {open.has(r.id) && <div className="mt-4 border-t border-line pt-4"><ResultDetails result={r} {...actions} /></div>}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr className="text-[13px] text-muted [&>th]:sticky [&>th]:top-14 [&>th]:z-10 [&>th]:bg-surface [&>th]:px-3 [&>th]:py-2.5 [&>th]:font-medium [&>th]:shadow-[inset_0_-1px_var(--line)] [&>th:first-child]:pl-6 [&>th:last-child]:pr-4">
          <th scope="col">Line</th>
          <th scope="col">Identifier</th>
          <th scope="col">Entity</th>
          <th scope="col">Validation</th>
          <th scope="col">Listing</th>
          <th scope="col">State</th>
          <th scope="col">Year</th>
          <th scope="col">Company type</th>
          <th scope="col" className="text-right">Actions</th>
        </tr>
      </thead>
      <tbody>
        {results.map((r) => {
          const cells = facts(r);
          const isOpen = open.has(r.id);
          return (
            <Fragment key={r.id}>
              <tr
                onClick={onRowClick(r.id)}
                className={`cursor-pointer border-line align-top transition-colors duration-100 [&>td]:px-3 [&>td]:py-2.5 [&>td:first-child]:pl-6 [&>td:last-child]:py-1.5 [&>td:last-child]:pr-4 ${isOpen ? "bg-bg" : "border-b last:border-0 hover:bg-bg"}`}
              >
                <td className="text-muted tabular-nums">{r.line}</td>
                <td className={r.identifier.length <= 24 ? "whitespace-nowrap" : "max-w-56"}><Identifier r={r} /><RepeatNote r={r} /></td>
                <td>{ENTITY[r.type]}</td>
                <td><StatusBadge status={r.status} /></td>
                {cells
                  ? cells.map((c) => (
                      <td key={c.label} className={c.quiet ? "text-[13px] leading-5 text-muted" : "tabular-nums"}>
                        {c.value}
                        {c.detail && <span className="block text-[13px] leading-5 text-muted">{c.detail}</span>}
                      </td>
                    ))
                  : <td colSpan={4}><Reason r={r} />{r.suggestions.length > 0 && <SuggestedFix result={r} onApply={actions.onApply} />}</td>}
                <td>{buttons(r)}</td>
              </tr>
              {isOpen && (
                <tr className="border-b border-line bg-bg last:border-0">
                  <td colSpan={9} className="px-6 pt-3 pb-6"><ResultDetails result={r} {...actions} /></td>
                </tr>
              )}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}
