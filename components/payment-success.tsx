"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Download, Mail, Ticket as TicketIcon } from "lucide-react";
import { orderService } from "@/lib/services";
import type { Order } from "@/lib/types";
import { Button, Card, ErrorState, LoadingState } from "@/components/ui";

export function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order");
  const [order, setOrder] = useState<Order>();
  const [error, setError] = useState(() => orderId ? "" : "Order tidak ditemukan.");
  useEffect(() => { if (!orderId) return; let active = true; const poll = () => orderService.getById(orderId).then((next) => { if (active) setOrder(next); if (active && next.status !== "PAID" && next.status !== "FAILED" && next.status !== "EXPIRED") window.setTimeout(poll, 3000); }).catch((caught) => active && setError(caught instanceof Error ? caught.message : "Gagal memuat status pembayaran.")); void poll(); return () => { active = false; }; }, [orderId]);
  if (error) return <div className="mx-auto max-w-2xl px-5 py-20"><ErrorState message={error} /></div>;
  if (!order) return <div className="mx-auto max-w-2xl px-5 py-20 text-center"><LoadingState label="Menunggu konfirmasi pembayaran..." /><p className="mt-4 text-xs text-ink/45">Status akan diperbarui setelah webhook Midtrans diverifikasi.</p></div>;
  if (order.status !== "PAID") return <div className="mx-auto max-w-2xl px-5 py-20 text-center"><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[2rem] bg-coral/10 text-coral">!</div><h1 className="mt-8 font-display text-4xl font-bold">Payment belum selesai.</h1><p className="mt-4 text-sm leading-6 text-ink/55">Order {order.reference} masih berstatus {order.status}. Kamu dapat kembali ke detail order untuk mencoba lagi.</p><Link href={`/orders/${order.id}`} className="mt-7 inline-flex"><Button>View order <ArrowRight className="h-4 w-4" /></Button></Link></div>;
  return <div className="mx-auto max-w-2xl px-5 py-16 text-center lg:py-24"><div className="mx-auto flex h-20 w-20 items-center justify-center rounded-[2rem] bg-lime shadow-soft"><Check className="h-9 w-9 text-ink" /></div><p className="mt-8 text-xs font-bold uppercase tracking-[0.18em] text-ink/40">Payment confirmed</p><h1 className="mt-3 font-display text-5xl font-bold leading-none tracking-tight">You&apos;re going places.</h1><p className="mx-auto mt-5 max-w-md text-sm leading-6 text-ink/55">Pembayaranmu berhasil dan e-ticket sudah dibuat.</p><Card className="mt-10 text-left"><div className="border-b border-line p-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">Order reference</p><p className="mt-2 font-display text-xl font-bold">{order.reference}</p><p className="mt-1 text-xs text-ink/45">{order.eventName}</p></div><div className="grid gap-3 p-5 sm:grid-cols-2"><div className="flex items-center gap-3 rounded-2xl bg-canvas p-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white"><Mail className="h-4 w-4" /></div><div><p className="text-[10px] font-bold uppercase tracking-widest text-ink/35">Confirmation</p><p className="mt-1 text-xs font-semibold">{order.customerEmail}</p></div></div><div className="flex items-center gap-3 rounded-2xl bg-canvas p-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white"><TicketIcon className="h-4 w-4" /></div><div><p className="text-[10px] font-bold uppercase tracking-widest text-ink/35">Your ticket</p><p className="mt-1 text-xs font-semibold">{order.tickets?.length ?? 0} ticket ready</p></div></div></div></Card><div className="mt-7 flex flex-wrap justify-center gap-3"><Link href={`/orders/${order.id}`}><Button size="lg">View my ticket <ArrowRight className="h-4 w-4" /></Button></Link><Button size="lg" variant="outline"><Download className="h-4 w-4" />Download receipt</Button></div></div>;
}
