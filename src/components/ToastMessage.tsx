import type { Toast } from "../hooks/useToast";

export function ToastMessage({ toast, onDismiss }: { toast: Toast | null; onDismiss: () => void }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-30 flex justify-center md:bottom-6">
      {toast && (
        <div key={toast.id} className="animate-reveal pointer-events-auto flex min-h-11 items-center gap-4 rounded-md bg-ink px-4 text-sm text-bg shadow-lg shadow-black/20">
          {toast.text}
          {toast.action && (
            <button type="button" className="min-h-11 font-semibold underline underline-offset-4 outline-offset-0 focus-visible:outline-bg" onClick={() => { toast.action?.run(); onDismiss(); }}>
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
