"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import { ticketService } from "@/lib/services";
import type { Ticket } from "@/lib/types";
import { ErrorState, LoadingState } from "@/components/ui";
import { QrTicket } from "@/components/qr-ticket";

export default function TicketPage() {
  const params = useParams<{ id: string }>();
  const [ticket, setTicket] = useState<Ticket>();
  const [error, setError] = useState("");
  useEffect(() => { if (!params.id) return; ticketService.getById(params.id).then(setTicket).catch((caught) => setError(caught instanceof Error ? caught.message : "Ticket tidak ditemukan.")); }, [params.id]);
  if (error) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message={error} /></div>;
  if (!ticket) return <div className="mx-auto max-w-2xl px-5 py-20"><LoadingState label="Memuat e-ticket..." /></div>;
  return <div className="mx-auto max-w-2xl px-5 py-12 lg:px-8 lg:py-20"><Link href={`/orders/${ticket.orderId}`} className="mb-8 inline-flex items-center gap-2 text-xs font-bold text-ink/50"><ArrowLeft className="h-4 w-4" />Back to order</Link><p className="text-xs font-bold uppercase tracking-[0.18em] text-ink/40">Digital ticket</p><h1 className="mt-3 font-display text-4xl font-bold tracking-tight">Show up with confidence.</h1><p className="mt-3 text-sm leading-6 text-ink/55">Tunjukkan QR code ini kepada event staff saat masuk.</p><div className="mt-8"><QrTicket ticket={ticket} /></div></div>;
}
