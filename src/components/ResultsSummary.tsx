import type { Result } from "../types/identifier";

export function ResultsSummary({ results }: { results: Result[] }) {
  const n = (test: (r: Result) => boolean) => results.filter(test).length;
  const valid = n((r) => r.status === "valid");
  const review = n((r) => r.status === "review");
  const invalid = n((r) => r.status === "invalid");

  const message =
    invalid === results.length ? "None of these identifiers are valid. Open a row to see what is wrong with it."
    : valid === results.length ? (results.length === 1 ? "This identifier is correctly formed." : `All ${results.length} identifiers are correctly formed.`)
    : [
        `${valid} of ${results.length} passed`,
        invalid ? `${invalid} failed` : "",
        review ? `${review} ${review === 1 ? "needs" : "need"} review` : "",
      ].filter(Boolean).join(", ") + ".";

  const stats = [
    { label: "Total", value: results.length },
    { label: "Valid", value: valid, tone: valid ? "text-ok" : "" },
    { label: "Invalid", value: invalid, tone: invalid ? "text-bad" : "" },
    ...(review ? [{ label: "Needs review", value: review, tone: "text-warn" }] : []),
    { label: "Companies", value: n((r) => r.type === "CIN") },
    { label: "LLPs", value: n((r) => r.type === "LLPIN") },
  ];

  return (
    <>
      <p className="mt-1 text-muted" role="status">{message}</p>
      <dl className="mt-6 grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line md:flex">
        {stats.map((s, i) => (
          <div key={s.label} className={`flex-1 bg-surface px-4 py-3 md:px-5 md:py-4 ${stats.length === 5 && i > 2 ? "max-md:[&:last-child]:col-span-2" : ""}`}>
            <dt className="text-[13px] leading-5 text-muted">{s.label}</dt>
            <dd className={`mt-1 text-2xl leading-8 font-semibold tracking-tight tabular-nums ${s.tone ?? ""}`}>{s.value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
