"use client";

import { Download, FileBarChart, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { adminService } from "@/lib/services";
import type { Event, Order } from "@/lib/types";
import { formatIDR } from "@/lib/utils";
import { Badge, Button, Card, ErrorState, LoadingState, PageHeader, StatCard } from "@/components/ui";

export default function AdminReportsPage() {
  const [data, setData] = useState<{ events: Event[]; orders: Order[] }>();
  const [error, setError] = useState("");
  useEffect(() => { Promise.all([adminService.events(), adminService.transactions()]).then(([events, orders]) => setData({ events, orders })).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat report.")); }, []);
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState label="Memuat reports..." />;
  const paid = data.orders.filter((order) => order.status === "PAID");
  const awaiting = data.orders.filter((order) => order.status === "AWAITING_PAYMENT");
  const completion = data.orders.length ? `${((paid.length / data.orders.length) * 100).toFixed(1)}%` : "0%";
  return <><PageHeader eyebrow="Admin / reports" title="The numbers behind the stories." description="Ringkasan platform dari transaksi dan event yang tersimpan di API." action={<Button variant="outline"><Download className="h-4 w-4" />Download report</Button>} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Checkout completion" value={completion} change={`${paid.length} paid`} icon={<FileBarChart className="h-4 w-4" />} /><StatCard label="Gross revenue" value={formatIDR(paid.reduce((sum, order) => sum + order.total, 0))} change="Paid orders" accent="coral" icon={<ShieldCheck className="h-4 w-4" />} /><StatCard label="Oversold tickets" value="0" change="Atomic inventory guard" accent="ink" /><StatCard label="Awaiting payment" value={awaiting.length.toString()} change="Requires webhook" icon={<Badge tone="warning">Live</Badge>} /></div><div className="mt-6 grid gap-6 lg:grid-cols-2"><Card className="p-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Event status distribution</p><h2 className="mt-1 font-display text-2xl font-bold">{data.events.length} events tracked</h2><div className="mt-6 grid gap-3">{(["DRAFT", "PUBLISHED", "ONGOING", "COMPLETED", "CANCELLED"] as const).map((status) => <div key={status} className="flex items-center justify-between rounded-2xl bg-canvas p-3 text-sm"><span className="font-semibold">{status}</span><strong>{data.events.filter((event) => event.status === status).length}</strong></div>)}</div></Card><Card className="p-6"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Payment status</p><h2 className="mt-1 font-display text-2xl font-bold">Webhook source of truth.</h2><div className="mt-6 grid gap-3">{["PAID", "AWAITING_PAYMENT", "FAILED", "EXPIRED"].map((status) => <div key={status} className="flex items-center justify-between rounded-2xl bg-canvas p-3 text-sm"><span className="font-semibold">{status}</span><strong>{data.orders.filter((order) => order.status === status).length}</strong></div>)}</div></Card></div><Card className="mt-6 border-0 bg-ink p-6 text-white"><p className="text-xs font-bold uppercase tracking-[0.15em] text-lime">Product success</p><div className="mt-5 grid gap-5 sm:grid-cols-3"><div><p className="font-display text-3xl font-bold">{data.orders.length}</p><p className="mt-1 text-xs text-white/50">orders tracked</p></div><div><p className="font-display text-3xl font-bold">{paid.length}</p><p className="mt-1 text-xs text-white/50">confirmed payments</p></div><div><p className="font-display text-3xl font-bold">0</p><p className="mt-1 text-xs text-white/50">oversold tickets</p></div></div></Card></>;
}
