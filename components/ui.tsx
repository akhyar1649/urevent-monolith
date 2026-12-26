"use client";

import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Button({ className, variant = "primary", size = "md", children, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "outline" | "danger"; size?: "sm" | "md" | "lg" }) {
  return (
    <button className={cn("inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-lime focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50", {
      "bg-ink text-white hover:-translate-y-0.5 hover:bg-[#1b293d]": variant === "primary",
      "bg-lime text-ink hover:-translate-y-0.5 hover:brightness-95": variant === "secondary",
      "bg-transparent text-ink hover:bg-ink/5": variant === "ghost",
      "border border-line bg-white text-ink hover:border-ink/30 hover:bg-ink/[0.03]": variant === "outline",
      "bg-coral text-white hover:-translate-y-0.5 hover:brightness-95": variant === "danger",
      "px-3 py-1.5 text-xs": size === "sm",
      "px-4 py-2.5 text-sm": size === "md",
      "px-5 py-3.5 text-sm": size === "lg",
    }, className)} {...props}>{children}</button>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-3xl border border-line bg-white shadow-[0_4px_20px_rgba(16,24,37,0.03)]", className)}>{children}</div>;
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "success" | "warning" | "danger" | "lime" | "dark" | "coral" }) {
  return <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.12em]", {
    "bg-ink/5 text-ink/60": tone === "neutral",
    "bg-[#e6f7e9] text-[#287544]": tone === "success",
    "bg-[#fff3d8] text-[#9a6812]": tone === "warning",
    "bg-[#ffe5e0] text-[#c44f38]": tone === "danger",
    "bg-coral text-white": tone === "coral",
    "bg-lime text-ink": tone === "lime",
    "bg-ink text-white": tone === "dark",
  })}>{children}</span>;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn("h-11 w-full rounded-2xl border border-line bg-white px-3.5 text-sm text-ink outline-none transition placeholder:text-ink/35 focus:border-ink focus:ring-2 focus:ring-ink/5", className)} {...props} />;
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cn("h-11 w-full rounded-2xl border border-line bg-white px-3.5 text-sm text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/5", className)} {...props} />;
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn("min-h-28 w-full resize-y rounded-2xl border border-line bg-white px-3.5 py-3 text-sm text-ink outline-none placeholder:text-ink/35 focus:border-ink focus:ring-2 focus:ring-ink/5", className)} {...props} />;
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="grid gap-2 text-sm font-semibold text-ink">{label}{children}{hint ? <span className="-mt-1 text-xs font-normal text-ink/45">{hint}</span> : null}</label>;
}

export function Spinner() { return <Loader2 className="h-4 w-4 animate-spin" />; }

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-line bg-white/60 px-6 py-16 text-center">{icon ? <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-lime/60 text-ink">{icon}</div> : null}<h3 className="font-display text-xl font-bold text-ink">{title}</h3><p className="mt-2 max-w-md text-sm leading-6 text-ink/55">{description}</p>{action ? <div className="mt-5">{action}</div> : null}</div>;
}

export function LoadingState({ label = "Loading..." }: { label?: string }) {
  return <div className="flex min-h-48 items-center justify-center gap-2 rounded-3xl border border-dashed border-line bg-white/60 text-sm text-ink/50"><Spinner />{label}</div>;
}

export function ErrorState({ message = "Something went wrong.", onRetry }: { message?: string; onRetry?: () => void }) {
  return <div className="flex min-h-48 flex-col items-center justify-center rounded-3xl border border-dashed border-coral/30 bg-coral/5 px-6 text-center"><p className="text-sm font-semibold text-[#b64a36]">{message}</p>{onRetry ? <Button className="mt-4" variant="outline" size="sm" onClick={onRetry}>Try again</Button> : null}</div>;
}

export function PageHeader({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end"> <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-ink/40">{eyebrow}</p><h1 className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>{description ? <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/55">{description}</p> : null}</div>{action ? <div className="shrink-0">{action}</div> : null}</div>;
}

export function StatCard({ label, value, change, icon, accent = "lime" }: { label: string; value: string; change?: string; icon?: ReactNode; accent?: "lime" | "coral" | "ink" }) {
  return <Card className="relative overflow-hidden p-5"><div className={cn("absolute right-0 top-0 h-20 w-20 rounded-bl-[2.5rem] opacity-70", accent === "lime" ? "bg-lime" : accent === "coral" ? "bg-coral/20" : "bg-ink/10")} /><div className="relative flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">{label}</p><p className="mt-3 font-display text-2xl font-bold text-ink">{value}</p>{change ? <p className="mt-2 text-xs font-semibold text-[#32834d]">↗ {change}</p> : null}</div>{icon ? <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/80 text-ink shadow-sm">{icon}</div> : null}</div></Card>;
}
