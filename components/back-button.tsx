"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

export function BackButton({ label = "Kembali" }: { label?: string }) {
  const router = useRouter();
  return <button type="button" onClick={() => router.back()} className="mb-6 inline-flex items-center gap-2 text-xs font-bold text-ink/50 transition hover:-translate-x-0.5 hover:text-ink"><ArrowLeft className="h-4 w-4" />{label}</button>;
}
