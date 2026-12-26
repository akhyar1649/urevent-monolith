"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Search } from "lucide-react";
import { orderService } from "@/lib/services";
import type { Order } from "@/lib/types";
import { formatIDR } from "@/lib/utils";
import { downloadOrdersCsv } from "@/lib/export-utils";
import { Badge, Card, EmptyState, ErrorState, Input, LoadingState, PageHeader, Select, Button } from "@/components/ui";

export default function OrganizerOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All payment status");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => { setLoading(true); orderService.listForOrganizer().then(setOrders).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat transaksi organizer.")).finally(() => setLoading(false)); };
  useEffect(() => {
    const handle = window.setTimeout(load, 0);
    return () => window.clearTimeout(handle);
  }, []);
  const filtered = useMemo(() => orders.filter((order) => `${order.reference} ${order.customerName} ${order.eventName}`.toLowerCase().includes(query.toLowerCase()) && (status === "All payment status" || order.status === status)), [orders, query, status]);
  return <><PageHeader eyebrow="Workspace / orders" title="Orders" description="A clear view of every transaction across your events." action={<Button disabled={!filtered.length} onClick={() => downloadOrdersCsv(filtered)} variant="outline"><Download className="h-4 w-4" />Export CSV</Button>} />{loading ? <LoadingState label="Memuat transaksi..." /> : error ? <ErrorState message={error} onRetry={load} /> : <Card className="overflow-hidden"><div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by name or reference..." className="pl-10" /></div><Select value={status} onChange={(event) => setStatus(event.target.value)} className="sm:w-48"><option>All payment status</option><option>PAID</option><option>AWAITING_PAYMENT</option><option>FAILED</option><option>EXPIRED</option></Select></div><div className="hidden grid-cols-[1fr_1.2fr_.7fr_.65fr_.6fr] gap-4 border-b border-line bg-canvas px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-ink/40 md:grid"><span>Order</span><span>Event</span><span>Amount</span><span>Status</span><span>Date</span></div><div className="divide-y divide-line">{filtered.map((order) => <div key={order.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1fr_1.2fr_.7fr_.65fr_.6fr] md:items-center"><div><p className="text-sm font-bold">{order.customerName}</p><p className="mt-1 text-xs text-ink/45">{order.reference}</p></div><div><p className="text-sm font-semibold">{order.eventName}</p><p className="mt-1 text-xs text-ink/45">{order.items.reduce((sum, item) => sum + item.quantity, 0)} ticket · {order.paymentMethod}</p></div><div className="text-sm font-bold">{formatIDR(order.total)}</div><div><Badge tone={order.status === "PAID" ? "success" : order.status === "FAILED" ? "danger" : "warning"}>{order.status}</Badge></div><div className="text-xs text-ink/45">{new Date(order.createdAt).toLocaleString("id-ID")}</div></div>)}{!filtered.length ? <EmptyState title="Tidak ada transaksi" description="Belum ada order yang sesuai filter." /> : null}</div></Card>}</>;
}
