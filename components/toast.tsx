"use client";

import { CheckCircle2, X } from "lucide-react";
import { useEffect } from "react";

export function Toast({ message, onClose, duration = 2000 }: { message: string; onClose: () => void; duration?: number }) {
  useEffect(() => {
    const timeout = window.setTimeout(onClose, duration);
    return () => window.clearTimeout(timeout);
  }, [duration, onClose]);

  return <div role="status" aria-live="polite" className="fixed right-5 top-5 z-[70] flex max-w-sm items-start gap-3 rounded-2xl border border-[#bfe5c7] bg-white p-4 text-sm font-semibold text-ink shadow-soft"><CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#32834d]" /><span className="flex-1 leading-5">{message}</span><button type="button" onClick={onClose} aria-label="Close notification" className="rounded-lg p-1 text-ink/40 transition hover:bg-ink/5 hover:text-ink"><X className="h-4 w-4" /></button></div>;
}
