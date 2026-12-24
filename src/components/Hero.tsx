import type { ReactNode } from "react";
import { Building2, Handshake, MonitorCheck } from "lucide-react";

const FACTS = [
  { Icon: Building2, text: "21-character CIN format" },
  { Icon: Handshake, text: "7-character LLPIN format" },
  { Icon: MonitorCheck, text: "Instant client-side validation" },
];

/** The midnight band. The live reading sits inside it, and the input card overlaps its lower edge. */
export function Hero({ children }: { children: ReactNode }) {
  return (
    <div className="night pb-16 lg:pb-20">
      <div className="wrap pt-8 md:pt-12">
        <p className="font-mono text-xs tracking-wide text-muted">FILESURE TOOLS / COMPANY IDENTIFICATION</p>
        <h1 className="mt-4 text-[34px] leading-[1.08] font-medium tracking-[-0.035em] md:text-[46px] lg:text-[50px] xl:text-[56px]">
          Know what a company number tells you.
        </h1>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
          <p className="max-w-[54ch] text-[15px] leading-6 text-muted md:text-base">
            Decode Indian CINs and LLPINs instantly. Validate formats, understand company classifications and identify
            incorporation details in seconds.
          </p>
          {/* Left out on phones, where the input should come first. */}
          <ul className="hidden flex-wrap gap-x-5 gap-y-2 text-[13px] sm:flex">
            {FACTS.map(({ Icon, text }) => (
              <li key={text} className="flex items-center gap-2">
                <Icon size={16} className="text-muted" aria-hidden />
                {text}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 border-t border-line pt-4 lg:mt-8 lg:pt-5">{children}</div>
      </div>
    </div>
  );
}
