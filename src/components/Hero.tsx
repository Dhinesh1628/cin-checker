import { Building2, Handshake, MonitorCheck } from "lucide-react";

const FACTS = [
  { Icon: Building2, text: "21-character CIN format" },
  { Icon: Handshake, text: "7-character LLPIN format" },
  { Icon: MonitorCheck, text: "Instant client-side validation" },
];

export function Hero() {
  return (
    <section className="wrap pt-10 pb-8 md:pt-16 md:pb-10">
      <p className="font-mono text-xs tracking-wide text-muted">FILESURE TOOLS / COMPANY IDENTIFICATION</p>
      <h1 className="mt-4 max-w-[18ch] text-[34px] leading-[1.08] font-semibold tracking-[-0.03em] md:text-[52px]">
        Know what a company number tells you.
      </h1>
      <p className="mt-4 max-w-[62ch] text-base text-muted md:text-lg md:leading-7">
        Decode Indian CINs and LLPINs instantly. Validate formats, understand company classifications and identify
        incorporation details in seconds.
      </p>
      <ul className="mt-6 flex flex-col gap-x-8 gap-y-2 text-sm sm:flex-row sm:flex-wrap">
        {FACTS.map(({ Icon, text }) => (
          <li key={text} className="flex items-center gap-2">
            <Icon size={16} className="text-muted" aria-hidden />
            {text}
          </li>
        ))}
      </ul>
    </section>
  );
}
