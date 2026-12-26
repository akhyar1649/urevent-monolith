"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CalendarDays, ChevronRight, Search, Ticket } from "lucide-react";
import { orderService } from "@/lib/services";
import type { Order } from "@/lib/types";
import { formatIDR } from "@/lib/utils";
import { BackButton } from "@/components/back-button";
import { Badge, Card, EmptyState, ErrorState, Input, LoadingState, PageHeader } from "@/components/ui";

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => { setLoading(true); orderService.list().then(setOrders).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat orders.")).finally(() => setLoading(false)); };
  useEffect(() => { const handle = window.setTimeout(load, 0); return () => window.clearTimeout(handle); }, []);
  const filtered = useMemo(() => orders.filter((order) => `${order.reference} ${order.eventName}`.toLowerCase().includes(query.toLowerCase())), [orders, query]);
  return <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8 lg:py-16"><BackButton label="Kembali" /><PageHeader eyebrow="Your urevent" title="Orders & tickets" description="Semua pembelian dan pass yang pernah kamu buat, tersimpan rapi di sini." action={<div className="relative w-full sm:w-56"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" /><Input value={query} onChange={(event) => setQuery(event.target.value)} className="pl-9" placeholder="Search orders..." /></div>} />{loading ? <LoadingState label="Memuat orders..." /> : error ? <ErrorState message={error} onRetry={load} /> : filtered.length ? <div className="grid gap-4">{filtered.map((order) => <Link key={order.id} href={`/orders/${order.id}`} className="group"><Card className="p-5 transition hover:-translate-y-0.5 hover:shadow-soft sm:p-6"><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-ink text-lime"><Ticket className="h-6 w-6" /></div><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><Badge tone={order.status === "PAID" ? "success" : order.status === "FAILED" || order.status === "EXPIRED" ? "danger" : "warning"}>{order.status}</Badge><span className="text-xs text-ink/35">{order.reference}</span></div><h2 className="mt-2 truncate font-display text-xl font-bold">{order.eventName}</h2><div className="mt-2 flex flex-wrap gap-3 text-xs text-ink/50"><span className="flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{new Date(order.eventDate).toLocaleDateString("id-ID", { dateStyle: "medium" })}</span><span>{order.items.reduce((sum, item) => sum + item.quantity, 0)} ticket</span></div></div><div className="flex items-center justify-between gap-6 border-t border-line pt-4 sm:block sm:border-0 sm:pt-0 sm:text-right"><p className="text-xs text-ink/40">Total</p><p className="mt-1 font-bold">{formatIDR(order.total)}</p><ChevronRight className="ml-auto mt-2 hidden h-4 w-4 text-ink/30 transition group-hover:translate-x-1 sm:block" /></div></div></Card></Link>)}</div> : <EmptyState icon={<Ticket className="h-5 w-5" />} title="Belum ada order" description="Cari event dan pesan ticket pertamamu." action={<Link href="/events" className="inline-flex items-center gap-2 text-sm font-bold">Browse events <ArrowUpRight className="h-4 w-4" /></Link>} />}<div className="mt-10 rounded-3xl bg-ink p-6 text-white sm:flex sm:items-center sm:justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.15em] text-lime">Want to go somewhere new?</p><h3 className="mt-2 font-display text-2xl font-bold">Find your next event.</h3></div><Link href="/events" className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-lime sm:mt-0">Browse events <ArrowUpRight className="h-4 w-4" /></Link></div></div>;
}
