import { Check, Minus } from "lucide-react";
import { validateCin } from "../lib/cinValidator";
import { validateLlpin } from "../lib/llpinValidator";
import { CinAnatomy } from "./CinAnatomy";
import { Anatomy } from "./Anatomy";

// The diagrams come from the real validators, so the guide can never disagree with the checker.
const CIN = validateCin("L17110MH1973PLC019786", new Date().getFullYear());
const LLPIN = validateLlpin("AAB-4321");

function Points({ yes, no }: { yes: string[]; no: string[] }) {
  return (
    <ul className="space-y-2 text-sm">
      {yes.map((t) => <li key={t} className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-ok" aria-hidden /><span><span className="sr-only">Tells you: </span>{t}</span></li>)}
      {no.map((t) => <li key={t} className="flex gap-2 text-muted"><Minus size={16} className="mt-1 shrink-0" aria-hidden /><span><span className="sr-only">Does not tell you: </span>{t}</span></li>)}
    </ul>
  );
}

export function FormatGuide() {
  return (
    <section id="guide" className="wrap pt-20 md:pt-24" aria-labelledby="guide-title">
      <h2 id="guide-title" className="max-w-[24ch] text-2xl font-semibold tracking-tight md:text-[32px] md:leading-10">
        Understand the structure behind every identifier.
      </h2>

      <div className="mt-8 divide-y divide-line rounded-lg border border-line bg-surface">
        <div className="p-4 md:p-8">
          <h3 className="text-lg font-semibold">CIN: 21 characters, six segments</h3>
          <p className="mt-1 mb-6 text-sm text-muted">Given to companies. The numbers in brackets are character positions.</p>
          <CinAnatomy segments={CIN.segments} positions />
        </div>
        <div className="grid gap-8 p-4 md:p-8 lg:grid-cols-2">
          <div>
            <h3 className="text-lg font-semibold">LLPIN: three letters, four digits</h3>
            <p className="mt-1 mb-6 text-sm text-muted">Given to limited liability partnerships. AAB-4321 and AAB4321 are the same number.</p>
            <div className="md:max-w-sm"><Anatomy segments={LLPIN.segments} /></div>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="mb-3 font-medium">From a CIN</h3>
              <Points yes={["Listed or unlisted", "State of registration", "Year of incorporation", "Company type"]} no={["Name or directors", "Whether it is active today"]} />
            </div>
            <div>
              <h3 className="mb-3 font-medium">From an LLPIN</h3>
              <Points yes={["That it is an LLP"]} no={["State", "Year of incorporation", "Listing status", "Whether it is active today"]} />
            </div>
          </div>
        </div>
      </div>
      <p className="mt-4 max-w-[84ch] text-[13px] leading-5 text-muted">
        This tool validates identifier structure and decodes embedded information. It does not verify the identifier against
        live MCA records or confirm a company’s current legal status.
      </p>
    </section>
  );
}
