import { useEffect } from "react";
import { X } from "lucide-react";
import { useUiStore } from "../store/useUiStore";

export function Toast() {
  const toast = useUiStore((state) => state.toast);
  const dismissToast = useUiStore((state) => state.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismissToast, 4200);
    return () => window.clearTimeout(timer);
  }, [toast, dismissToast]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.kind}`} role="status">
      <span>{toast.message}</span>
      <button type="button" className="icon-button" onClick={dismissToast} aria-label="Dismiss">
        <X size={16} />
      </button>
    </div>
  );
}
