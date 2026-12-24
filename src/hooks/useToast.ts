import { useCallback, useEffect, useRef, useState } from "react";

export interface Toast {
  id: number;
  text: string;
  action?: { label: string; run: () => void };
}

export type Notify = (text: string, action?: Toast["action"]) => void;

export function useToast() {
  const [toast, setToast] = useState<Toast | null>(null);
  const lastId = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const dismiss = useCallback(() => setToast(null), []);
  const notify = useCallback<Notify>((text, action) => {
    clearTimeout(timer.current);
    setToast({ id: ++lastId.current, text, action });
    // Longer when there is something to press.
    timer.current = setTimeout(() => setToast(null), action ? 8000 : 2600);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);

  return { toast, notify, dismiss };
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
