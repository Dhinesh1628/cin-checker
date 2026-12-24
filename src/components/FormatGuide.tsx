import { Check, Minus } from "lucide-react";
import { validateCin } from "../lib/cinValidator";
import { validateLlpin } from "../lib/llpinValidator";
import { Anatomy } from "./Anatomy";
import { CinAnatomy } from "./CinAnatomy";

// The diagrams come from the real validators, so the guide can never disagree with the checker.
const CIN = validateCin("L17110MH1973PLC019786", new Date().getFullYear());
const LLPIN = validateLlpin("AAB-4321");

const COMPARISON: { fact: string; cin: boolean; llpin: boolean }[] = [
  { fact: "Company or LLP", cin: true, llpin: true },
  { fact: "Listed or unlisted", cin: true, llpin: false },
  { fact: "State of registration", cin: true, llpin: false },
  { fact: "Year of incorporation", cin: true, llpin: false },
  { fact: "Company type", cin: true, llpin: false },
  { fact: "Name or directors", cin: false, llpin: false },
  { fact: "Whether it is active today", cin: false, llpin: false },
];

function Answer({ yes }: { yes: boolean }) {
  return (
    <td className="py-3 text-center">
      {yes ? <Check size={18} className="inline text-ok" aria-hidden /> : <Minus size={18} className="inline text-control" aria-hidden />}
      <span className="sr-only">{yes ? "Yes" : "No"}</span>
    </td>
  );
}

export function FormatGuide() {
  return (
    <section id="guide" className="wrap -scroll-mt-12 pt-24 md:-scroll-mt-20 md:pt-32" aria-labelledby="guide-title">
      <h2 id="guide-title" className="max-w-[22ch] text-[28px] leading-9 font-medium tracking-[-0.03em] md:text-[40px] md:leading-[1.15]">
        Understand the structure behind every identifier.
      </h2>

      <div className="mt-8 md:mt-12">
        <h3 className="text-lg font-semibold tracking-tight">CIN: 21 characters, six segments</h3>
        <p className="mt-1 text-sm text-muted">Given to companies. The numbers in brackets are character positions.</p>
        <div className="mt-5 rounded-lg border border-line bg-surface px-4 py-2 md:px-8 lg:py-8">
          <CinAnatomy segments={CIN.segments} positions />
        </div>
      </div>

      <div className="mt-12 grid gap-12 md:mt-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
        <div>
          <h3 className="text-lg font-semibold tracking-tight">LLPIN: three letters, four digits</h3>
          <p className="mt-1 text-sm text-muted">Given to limited liability partnerships. AAB-4321 and AAB4321 are the same number.</p>
          <div className="mt-5 rounded-lg border border-line bg-surface px-4 py-2 md:px-8 lg:py-8">
            <Anatomy segments={LLPIN.segments} />
          </div>
        </div>
        <div>
          <h3 className="text-lg font-semibold tracking-tight">What each number can tell you</h3>
          <table className="mt-3 w-full text-left text-sm">
            <thead>
              <tr className="border-b border-control text-[13px] text-muted">
                <th scope="col" className="py-3 font-medium"><span className="sr-only">Fact</span></th>
                <th scope="col" className="w-20 py-3 text-center font-medium md:w-28">CIN</th>
                <th scope="col" className="w-20 py-3 text-center font-medium md:w-28">LLPIN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {COMPARISON.map((c) => (
                <tr key={c.fact}>
                  <th scope="row" className="py-3 font-normal">{c.fact}</th>
                  <Answer yes={c.cin} />
                  <Answer yes={c.llpin} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-10 max-w-[84ch] text-[13px] leading-5 text-muted">
        This tool validates identifier structure and decodes embedded information. It does not verify the identifier against
        live MCA records or confirm a company’s current legal status.
      </p>
    </section>
  );
}
