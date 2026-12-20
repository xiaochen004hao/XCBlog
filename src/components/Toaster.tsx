import { dismissToast, useToasts } from "../lib/toast";

export function Toaster() {
  const toasts = useToasts();
  return (
    <div aria-live="polite" role="status" className="pointer-events-none fixed inset-x-0 bottom-24 z-[90] flex justify-center">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="toast-in pointer-events-auto fixed bottom-24 left-1/2 flex max-w-[90vw] items-center gap-4 rounded-full border border-line bg-bg/90 px-5 py-2.5 text-sm shadow-lg shadow-black/5 backdrop-blur-md"
        >
          <span>{t.message}</span>
          {t.action && (
            <button
              type="button"
              className="text-accent underline-offset-4 hover:underline"
              onClick={() => {
                t.action?.run();
                dismissToast(t.id);
              }}
            >
              {t.action.label}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
