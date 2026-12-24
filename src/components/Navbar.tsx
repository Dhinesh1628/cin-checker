import { useEffect, useState } from "react";
import { ArrowUpRight, Menu, Moon, Sun, X } from "lucide-react";
import { IconButton } from "./ui";

const LINKS = [
  { href: "#guide", label: "Format Guide" },
  { href: "#about", label: "About" },
];

function useTheme() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");
  const toggle = () => {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem("theme", next ? "dark" : "light");
    } catch {
      // Private browsing can block storage. The switch still works for this visit.
    }
  };
  return { dark, toggle };
}

export function Navbar() {
  const [open, setOpen] = useState(false);
  const { dark, toggle } = useTheme();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="night sticky top-0 z-20 border-b border-line">
      <nav className="wrap flex h-14 items-center gap-2 sm:gap-6" aria-label="Main">
        <a href="#top" className="flex min-h-11 items-center gap-2 rounded-sm text-[15px] whitespace-nowrap sm:gap-3 sm:text-base">
          <span className="font-semibold tracking-tight">FileSure</span>
          <span className="h-4 w-px bg-control" aria-hidden />
          <span className="text-muted">CIN Checker</span>
        </a>

        <ul className="ml-auto hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <a href={l.href} className="rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-tint hover:text-ink">{l.label}</a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <IconButton label={dark ? "Use light appearance" : "Use dark appearance"} onClick={toggle}>
            {dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
          </IconButton>
          <a href="https://www.filesure.in/" className="hidden items-center gap-1 rounded-md px-3 py-2 text-sm text-muted transition-colors hover:bg-tint hover:text-ink md:flex">
            filesure.in <ArrowUpRight size={14} aria-hidden />
          </a>
          <IconButton label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" className="md:hidden" onClick={() => setOpen(!open)}>
            {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
          </IconButton>
        </div>
      </nav>

      {open && (
        <ul id="mobile-menu" className="wrap animate-reveal absolute inset-x-0 border-b border-line bg-surface py-2 shadow-lg shadow-black/5 md:hidden">
          {[...LINKS, { href: "https://www.filesure.in/", label: "filesure.in" }].map((l) => (
            <li key={l.href}>
              <a href={l.href} onClick={() => setOpen(false)} className="flex min-h-11 items-center gap-1">
                {l.label}
                {l.href.startsWith("http") && <ArrowUpRight size={14} aria-hidden />}
              </a>
            </li>
          ))}
        </ul>
      )}
    </header>
  );
}
