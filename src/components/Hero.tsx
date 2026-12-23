import { Building2, Handshake, MonitorCheck } from "lucide-react";

const FACTS = [
  { Icon: Building2, text: "21-character CIN format" },
  { Icon: Handshake, text: "7-character LLPIN format" },
  { Icon: MonitorCheck, text: "Instant client-side validation" },
];

export function Hero() {
  return (
    <section className="wrap pt-7 pb-6 md:pt-10 md:pb-8">
      <p className="font-mono text-xs tracking-wide text-muted">FILESURE TOOLS / COMPANY IDENTIFICATION</p>
      <h1 className="mt-3 text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] md:text-[44px]">
        Know what a company number tells you.
      </h1>
      <p className="mt-3 max-w-[76ch] text-[15px] leading-6 text-muted md:text-base">
        Decode Indian CINs and LLPINs instantly. Validate formats, understand company classifications and identify
        incorporation details in seconds.
      </p>
      {/* Left out on phones, where the input should come first. The checker itself shows all three. */}
      <ul className="mt-4 hidden flex-wrap gap-x-8 gap-y-2 text-sm sm:flex">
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
