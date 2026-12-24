const SOURCES = [
  { href: "https://www.falconebiz.com/blogs/cin-number-meaning-format-and-state-codes-explained.html", label: "Falcon Ebiz, CIN format and state codes" },
  { href: "https://ofinlegal.com/tools-calculators/cin-llpin-lookup/", label: "Ofin Legal, CIN and LLPIN lookup" },
  { href: "https://corpintel.io/blog/llpin-cin-fcrn-identifier-differences", label: "CorpIntel, how LLPIN, CIN and FCRN differ" },
  { href: "https://ibclaw.in/establishment-of-rocs-under-companies-act-2013-mca-notification-no-so-4850e-dated-23-10-2025/", label: "IBC Laws, the 2025 notification on new registrar offices" },
];

export function About() {
  return (
    <section id="about" className="wrap -scroll-mt-12 pt-24 md:-scroll-mt-20 md:pt-32" aria-labelledby="about-title">
      <h2 id="about-title" className="text-[28px] leading-9 font-medium tracking-[-0.03em] md:text-[40px] md:leading-[1.15]">About this checker</h2>
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="max-w-[62ch] space-y-4 text-muted">
          <p>
            Some CIN codes name a registrar office instead of a state. PN is Pune and TZ is Coimbatore, for example. Newer codes
            replaced older ones in Telangana, Odisha and Uttarakhand. This checker knows both sets.
          </p>
          <p>
            We found no official list of codes from MCA. An unknown company type is marked for review rather than
            invalid, because the gap may be in our list.
          </p>
        </div>
        <div>
          <h3 className="font-medium">Sources</h3>
          <ul className="mt-2 space-y-2 text-sm">
            {SOURCES.map((s) => (
              <li key={s.href}><a href={s.href} className="underline decoration-control underline-offset-4 transition-colors hover:decoration-ink">{s.label}</a></li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
