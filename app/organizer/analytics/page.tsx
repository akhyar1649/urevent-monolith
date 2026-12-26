"use client";

import { ArrowUpRight, Download, Ticket, TrendingUp, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { analyticsService } from "@/lib/services";
import { formatIDR } from "@/lib/utils";
import { downloadOrganizerReport } from "@/lib/export-utils";
import { Badge, Button, Card, ErrorState, LoadingState, PageHeader, StatCard } from "@/components/ui";

export default function OrganizerAnalyticsPage() {
  const [metrics, setMetrics] = useState<Awaited<ReturnType<typeof analyticsService.getOrganizerOverview>>>();
  const [error, setError] = useState("");
  useEffect(() => { analyticsService.getOrganizerOverview().then(setMetrics).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat analytics.")); }, []);
  if (error) return <ErrorState message={error} />;
  if (!metrics) return <LoadingState label="Memuat analytics..." />;
  const conversion = metrics.orders ? `${((metrics.paidOrders / metrics.orders) * 100).toFixed(1)}%` : "0%";
  return <><PageHeader eyebrow="Workspace / analytics" title="See the bigger picture." description="Metrik aktual dari transaksi dan check-in event kamu." action={<Button variant="outline" onClick={() => downloadOrganizerReport(metrics)}><Download className="h-4 w-4" />Download report</Button>} /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><StatCard label="Gross revenue" value={formatIDR(metrics.grossRevenue)} icon={<TrendingUp className="h-4 w-4" />} /><StatCard label="Tickets sold" value={metrics.ticketsSold.toLocaleString("id-ID")} accent="coral" icon={<Ticket className="h-4 w-4" />} /><StatCard label="Conversion rate" value={conversion} accent="ink" icon={<ArrowUpRight className="h-4 w-4" />} /><StatCard label="Check-ins" value={metrics.checkIns.toLocaleString("id-ID")} icon={<Users className="h-4 w-4" />} /></div><div className="mt-6 grid gap-6 lg:grid-cols-2"><Card className="p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Inventory snapshot</p><h2 className="mt-1 font-display text-2xl font-bold">Remaining inventory</h2></div><Badge tone="lime">Live</Badge></div><p className="mt-10 font-display text-6xl font-bold">{metrics.remainingInventory.toLocaleString("id-ID")}</p><p className="mt-3 text-sm leading-6 text-ink/55">Ticket masih tersedia di seluruh event milik organizer ini.</p></Card><Card className="p-6"><div className="flex items-center justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Data coverage</p><h2 className="mt-1 font-display text-2xl font-bold">Reliable by default.</h2></div><Badge tone="success">API source</Badge></div><div className="mt-8 grid gap-4"><div className="flex justify-between border-b border-line pb-3 text-sm"><span className="text-ink/55">Orders</span><strong>{metrics.orders.toLocaleString("id-ID")}</strong></div><div className="flex justify-between border-b border-line pb-3 text-sm"><span className="text-ink/55">Paid orders</span><strong>{metrics.paidOrders.toLocaleString("id-ID")}</strong></div><div className="flex justify-between text-sm"><span className="text-ink/55">Check-ins</span><strong>{metrics.checkIns.toLocaleString("id-ID")}</strong></div></div></Card></div></>;
}
