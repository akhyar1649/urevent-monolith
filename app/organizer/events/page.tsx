"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Edit3, Eye, Plus, Search, Send } from "lucide-react";
import { eventService } from "@/lib/services";
import type { Event } from "@/lib/types";
import { Toast } from "@/components/toast";
import { Badge, Button, Card, EmptyState, ErrorState, Input, LoadingState, PageHeader, Select } from "@/components/ui";

export default function OrganizerEventsPage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All status");
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");
  const load = () => { setLoading(true); setError(""); eventService.listOwned().then(setEvents).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat event organizer.")).finally(() => setLoading(false)); };
  useEffect(() => { const handle = window.setTimeout(load, 0); return () => window.clearTimeout(handle); }, []);
  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get("toast");
    if (!value) return;
    const message = value === "published" ? "Event berhasil dipublish." : "Draft event berhasil disimpan.";
    const handle = window.setTimeout(() => setToast(message), 0);
    router.replace("/organizer/events", { scroll: false });
    return () => window.clearTimeout(handle);
  }, [router]);
  const filtered = useMemo(() => events.filter((event) => `${event.name} ${event.city}`.toLowerCase().includes(query.toLowerCase()) && (status === "All status" || event.status === status)), [events, query, status]);
  async function publish(event: Event) { await eventService.publish(event.id); load(); }
  return <>{toast ? <Toast message={toast} onClose={() => setToast("")} /> : null}<PageHeader eyebrow="Workspace / events" title="Your events" description="Create, publish, and keep every event moving." action={<Link href="/organizer/events/new"><Button><Plus className="h-4 w-4" />Create event</Button></Link>} />{loading ? <LoadingState label="Memuat event..." /> : error ? <ErrorState message={error} onRetry={load} /> : <Card className="overflow-hidden"><div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row"><div className="relative flex-1"><Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search events..." className="pl-10" /></div><Select value={status} onChange={(event) => setStatus(event.target.value)} className="sm:w-44"><option>All status</option><option>DRAFT</option><option>PUBLISHED</option><option>ONGOING</option><option>COMPLETED</option></Select></div><div className="hidden grid-cols-[1.4fr_.65fr_.7fr_.6fr_40px] gap-4 border-b border-line bg-canvas px-5 py-3 text-[10px] font-bold uppercase tracking-widest text-ink/40 md:grid"><span>Event</span><span>Status</span><span>Tickets sold</span><span>Revenue</span><span /></div><div className="divide-y divide-line">{filtered.map((event) => { const sold = event.tickets.reduce((sum, ticket) => sum + ticket.sold, 0); const revenue = event.tickets.reduce((sum, ticket) => sum + ticket.sold * ticket.price, 0); return <div key={event.id} className="grid gap-3 px-5 py-4 md:grid-cols-[1.4fr_.65fr_.7fr_.6fr_40px] md:items-center"><div className="flex items-center gap-3"><div className="h-12 w-12 overflow-hidden rounded-xl"><img src={event.banner} alt="" className="h-full w-full object-cover" /></div><div className="min-w-0"><p className="truncate text-sm font-bold">{event.name}</p><p className="mt-1 text-xs text-ink/45">{event.city} · {new Date(event.startDate).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p></div></div><div><Badge tone={event.status === "DRAFT" ? "warning" : event.status === "ONGOING" ? "lime" : "success"}>{event.status}</Badge></div><div className="text-sm font-semibold">{sold.toLocaleString("id-ID")} <span className="text-xs font-normal text-ink/40">/ {event.tickets.reduce((sum, ticket) => sum + ticket.quantity, 0).toLocaleString("id-ID")}</span></div><div className="text-sm font-semibold">Rp {(revenue / 1000000).toFixed(1)} jt</div><div className="flex justify-end"><Link href={`/organizer/events/${event.id}/edit`} className="rounded-xl p-2 text-ink/45 transition hover:bg-ink/5 hover:text-ink"><Edit3 className="h-4 w-4" /></Link></div><div className="flex gap-2 md:hidden"><Link href={`/events/${event.slug}`}><Button size="sm" variant="outline"><Eye className="h-3.5 w-3.5" />View</Button></Link>{event.status === "DRAFT" ? <Button size="sm" variant="secondary" onClick={() => void publish(event)}><Send className="h-3.5 w-3.5" />Publish</Button> : null}</div></div>; })}{!filtered.length ? <EmptyState title="Belum ada event" description="Buat event pertama dari workspace organizer." /> : null}</div></Card>}</>;
}
