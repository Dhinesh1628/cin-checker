import { useEffect, useMemo, useRef, useState } from "react";
import { About } from "./components/About";
import { Footer } from "./components/Footer";
import { FormatGuide } from "./components/FormatGuide";
import { Hero } from "./components/Hero";
import { IdentifierInput } from "./components/IdentifierInput";
import { Navbar } from "./components/Navbar";
import { Readout } from "./components/Readout";
import { Results } from "./components/Results";
import { ToastMessage } from "./components/ToastMessage";
import { useIdentifierChecker } from "./hooks/useIdentifierChecker";
import { copyText, useToast } from "./hooks/useToast";
import { normalise, splitLines } from "./lib/identifierParser";
import { downloadCsv, toText, toTsv } from "./lib/csvExporter";
import type { Result } from "./types/identifier";

/** Chosen to show each outcome: valid, registrar code, LLP, fixable, unknown state, needs review. */
const SAMPLE = [
  "L17110MH1973PLC019786",
  "U72900KA2010PTC086596",
  "L29191PN1960PLC020063",
  "AAB-4321",
  "L1711OMH1973PLC019786",
  "L17110XX1973PLC01978",
  "U74999DL2016ABC123456",
].join("\n");

export default function App() {
  const checker = useIdentifierChecker();
  const { toast, notify, dismiss } = useToast();
  const input = useRef<HTMLTextAreaElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  /** Changes on each decode, so filters and open rows start fresh. */
  const [run, setRun] = useState(0);
  const jumpToResults = useRef(false);
  /** The line the cursor is on is the one read out in the header. */
  const [caret, setCaret] = useState(0);
  const lines = useMemo(() => splitLines(checker.text), [checker.text]);
  const cursorLine = Math.min(splitLines(checker.text.slice(0, caret)).length, lines.length);
  // On a blank line, keep showing the last number above it.
  const above = lines.slice(0, cursorLine).findLastIndex((line) => normalise(line) !== "") + 1;
  const active = above || cursorLine;
  /** The line just fixed. Its button is gone, so focus moves to that row instead of being lost. */
  const fixedLine = useRef<number | null>(null);

  // Runs once the new results are on the page. Doing this right after setRun
  // would race with React drawing them.
  useEffect(() => {
    if (fixedLine.current !== null) {
      const row = document.querySelector<HTMLElement>(`[data-line="${fixedLine.current}"]`);
      fixedLine.current = null;
      (row ?? heading.current)?.focus({ preventScroll: row !== null });
    }
    if (!jumpToResults.current) return;
    jumpToResults.current = false;
    heading.current?.focus({ preventScroll: true });
    heading.current?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [run]);

  // Instant, because a smooth scroll still running would undo the next jump to the results.
  const focusInput = () => {
    input.current?.focus({ preventScroll: true });
    input.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
  };

  const decode = async (text: string, jump = true) => {
    if (!(await checker.decode(text))) {
      focusInput();
      return;
    }
    jumpToResults.current = jump;
    setRun((n) => n + 1);
  };

  const paste = async () => {
    try {
      const pasted = await navigator.clipboard.readText();
      if (!pasted.trim()) return notify("Your clipboard has no text");
      // Add to what is there rather than replace it.
      const before = checker.text.trim() ? checker.text.replace(/\n?$/, "\n") : "";
      checker.edit(before + pasted);
      setCaret(before.length + pasted.length);
      focusInput();
    } catch {
      focusInput();
      notify("Your browser blocked this. Paste into the box instead.");
    }
  };

  const clear = () => {
    const before = checker.text;
    const hadResults = checker.results !== null;
    checker.clear();
    setCaret(0);
    focusInput();
    if (before) notify("List cleared", { label: "Undo", run: () => { checker.edit(before); if (hadResults) void decode(before, false); } });
  };

  const copy = async (text: string, done: string) =>
    notify((await copyText(text)) ? done : "Your browser blocked copying");

  const apply = (r: Result) => {
    const next = checker.applySuggestion(r);
    if (next === null) return notify("That line has changed. Decode again first.");
    fixedLine.current = r.line;
    void decode(next, false);
    notify(r.suggestions.length > 1 ? `Line ${r.line} split` : `Line ${r.line} updated`);
  };

  return (
    <div id="top">
      <a href="#identifiers" className="sr-only z-40 rounded-md bg-accent px-4 py-2 text-on-accent focus:not-sr-only focus:fixed focus:top-2 focus:left-2">Skip to the checker</a>
      <Navbar />
      <main>
        <Hero>
          <Readout line={lines[active - 1] ?? ""} lineNumber={active} />
        </Hero>
        <IdentifierInput
          text={checker.text}
          activeLine={active}
          onCaret={setCaret}
          results={checker.results}
          stale={checker.stale}
          problem={checker.problem}
          busy={checker.busy}
          inputRef={input}
          onEdit={(text) => {
            checker.edit(text);
            // Undo would replace what is being typed now.
            if (toast?.action) dismiss();
          }}
          onDecode={() => void decode(checker.text)}
          onClear={clear}
          onSample={() => { checker.edit(SAMPLE); void decode(SAMPLE); }}
          onPaste={() => void paste()}
          onKeepFirstBatch={() => void decode(checker.keepFirstBatch())}
        />
        {checker.results && (
          <Results
            key={run}
            results={checker.results}
            stale={checker.stale}
            headingRef={heading}
            onRefresh={() => void decode(checker.text)}
            onCopyId={(r) => void copy(r.identifier, "Identifier copied")}
            onCopyResult={(r) => void copy(toText(r), "Decoded result copied")}
            onApply={apply}
            onCopyAll={(shown) => void copy(toTsv(shown), `${shown.length} ${shown.length === 1 ? "result" : "results"} copied`)}
            onDownload={(shown) => { downloadCsv(shown); notify("CSV downloaded"); }}
          />
        )}
        <FormatGuide />
        <About />
      </main>
      <Footer />
      <ToastMessage toast={toast} onDismiss={dismiss} />
    </div>
  );
}
