import { ArrowUpRight } from "lucide-react";

const LINKS = [
  { href: "#guide", label: "Format Guide" },
  { href: "#about", label: "About" },
  { href: "https://github.com/Dhinesh1628/cin-checker", label: "Source code" },
  { href: "https://www.filesure.in/", label: "filesure.in" },
];

export function Footer() {
  return (
    <footer className="night mt-24 md:mt-32">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-6 py-10 md:py-14">
        <div>
          <p className="text-xl font-semibold tracking-tight">FileSure</p>
          <p className="mt-2 text-sm text-muted">A take-home project made for FileSure. Not an official FileSure or MCA service.</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 text-sm">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="flex min-h-11 items-center gap-1 text-muted transition-colors hover:text-ink lg:min-h-8">
                {l.label}
                {l.href.startsWith("http") && <ArrowUpRight size={14} aria-hidden />}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
