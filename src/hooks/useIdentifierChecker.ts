import { useCallback, useRef, useState } from "react";
import { BatchLimitError, checkBatch, countIdentifiers, MAX_BATCH, normalise, splitLines } from "../lib/identifierParser";
import type { Result } from "../types/identifier";

export type Problem = { kind: "empty" } | { kind: "limit"; found: number };

export function useIdentifierChecker() {
  const [text, setText] = useState("");
  const [results, setResults] = useState<Result[] | null>(null);
  /** The text the current results came from. */
  const [checkedText, setCheckedText] = useState("");
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const latestRun = useRef(0);

  const edit = useCallback((next: string) => {
    setText(next);
    setProblem(null);
  }, []);

  /** Returns true when there are results to show. */
  const decode = useCallback(async (input: string): Promise<boolean> => {
    if (countIdentifiers(input) === 0) {
      setProblem({ kind: "empty" });
      return false;
    }
    const run = ++latestRun.current;
    setProblem(null);
    setBusy(true);
    try {
      const next = await checkBatch(input);
      if (run !== latestRun.current) return false; // a newer run has taken over
      setResults(next);
      setCheckedText(input);
      return true;
    } catch (e) {
      if (!(e instanceof BatchLimitError)) throw e;
      setProblem({ kind: "limit", found: e.found });
      return false;
    } finally {
      if (run === latestRun.current) setBusy(false);
    }
  }, []);

  const clear = useCallback(() => {
    latestRun.current++;
    setText("");
    setResults(null);
    setCheckedText("");
    setProblem(null);
    setBusy(false);
  }, []);

  /** Cuts the list to the batch limit. */
  const keepFirstBatch = useCallback((): string => {
    const lines = splitLines(text);
    let seen = 0;
    const end = lines.findIndex((line) => normalise(line) !== "" && ++seen > MAX_BATCH);
    const kept = (end === -1 ? lines : lines.slice(0, end)).join("\n");
    edit(kept);
    return kept;
  }, [text, edit]);

  /** Puts a suggestion in place of its line. Returns null if that line has since been edited. */
  const applySuggestion = useCallback((r: Result): string | null => {
    const lines = splitLines(text);
    if (lines[r.line - 1] !== r.source) return null;
    lines[r.line - 1] = r.suggestions.join("\n");
    const next = lines.join("\n");
    edit(next);
    return next;
  }, [text, edit]);

  return {
    text, edit, results, problem, busy,
    stale: results !== null && text !== checkedText,
    decode, clear, keepFirstBatch, applySuggestion,
  };
}
