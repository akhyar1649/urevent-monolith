"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, MapPin, Receipt, Ticket as TicketIcon } from "lucide-react";
import { orderService } from "@/lib/services";
import type { Order } from "@/lib/types";
import { formatIDR } from "@/lib/utils";
import { Badge, Card, ErrorState, LoadingState, PageHeader } from "@/components/ui";
import { QrTicket } from "@/components/qr-ticket";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState("");
  useEffect(() => { if (!params.id) return; orderService.getById(params.id).then(setOrder).catch((caught) => setError(caught instanceof Error ? caught.message : "Order tidak ditemukan.")); }, [params.id]);
  if (error) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message={error} /></div>;
  if (!order) return <div className="mx-auto max-w-5xl px-5 py-20 lg:px-8"><LoadingState label="Memuat order..." /></div>;
  const tickets = order.tickets ?? [];
  return <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8 lg:py-16"><Link href="/orders" className="mb-7 inline-flex items-center gap-2 text-xs font-bold text-ink/50"><ArrowLeft className="h-4 w-4" />Back to orders</Link><PageHeader eyebrow={order.reference} title={order.eventName} description={order.status === "PAID" ? "Order confirmed. Your tickets are ready when you are." : "Pembayaran masih menunggu konfirmasi."} action={<Badge tone={order.status === "PAID" ? "success" : order.status === "FAILED" || order.status === "EXPIRED" ? "danger" : "warning"}>{order.status}</Badge>} /><div className="grid gap-6 lg:grid-cols-[1fr_320px]"><div className="grid gap-5"><div className="grid gap-3 sm:grid-cols-3"><Card className="p-4"><CalendarDays className="h-4 w-4 text-coral" /><p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-ink/35">Date</p><p className="mt-1 text-sm font-bold">{new Date(order.eventDate).toLocaleDateString("id-ID", { dateStyle: "medium" })}</p></Card><Card className="p-4"><MapPin className="h-4 w-4 text-coral" /><p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-ink/35">Venue</p><p className="mt-1 text-sm font-bold">{order.eventVenue}</p></Card><Card className="p-4"><TicketIcon className="h-4 w-4 text-coral" /><p className="mt-3 text-[10px] font-bold uppercase tracking-widest text-ink/35">Tickets</p><p className="mt-1 text-sm font-bold">{tickets.length || order.items.reduce((sum, item) => sum + item.quantity, 0)} passes</p></Card></div>{order.status === "PAID" ? <><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-ink/40">Your passes</p><h2 className="mt-2 font-display text-2xl font-bold">Ready to show up.</h2></div><Badge tone="lime">QR enabled</Badge></div>{tickets.length ? tickets.map((ticket) => <QrTicket key={ticket.id} ticket={ticket} />) : <Card className="p-6"><p className="text-sm text-ink/55">Ticket sedang dibuat. Refresh beberapa saat lagi.</p></Card>}</> : <Card className="p-6"><p className="text-sm leading-6 text-ink/55">Ticket akan muncul setelah pembayaran dikonfirmasi oleh Midtrans.</p></Card>}</div><Card className="h-fit p-5"><div className="flex items-center gap-3"><div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink text-white"><Receipt className="h-4 w-4" /></div><div><p className="text-xs font-bold uppercase tracking-widest text-ink/35">Order summary</p><p className="mt-1 text-sm font-bold">{order.reference}</p></div></div><div className="mt-6 grid gap-3 border-b border-line pb-5 text-sm">{order.items.map((item) => <div key={item.ticketTypeId} className="flex justify-between gap-3"><span className="text-ink/55">{item.name} × {item.quantity}</span><span className="font-semibold">{formatIDR(item.price * item.quantity)}</span></div>)}</div><div className="mt-5 flex justify-between text-sm"><span className="font-semibold text-ink/45">Total</span><strong>{formatIDR(order.total)}</strong></div><p className="mt-5 text-xs leading-5 text-ink/40">Confirmation sent to {order.customerEmail}.</p></Card></div></div>;
}
