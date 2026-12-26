"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronDown, Filter, Search, SlidersHorizontal } from "lucide-react";
import { EventCard } from "@/components/event-card";
import { Badge, Button, EmptyState, ErrorState, Input, LoadingState, Select } from "@/components/ui";
import { eventService } from "@/lib/services";
import type { Event } from "@/lib/types";

const categories = ["All categories", "Music", "Conference", "Food & Drink", "Wellness", "Art & Culture", "Community", "Workshop", "Travel"];

function EventsPageContent() {
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const [category, setCategory] = useState(searchParams.get("category") ?? "All categories");
  const [city, setCity] = useState(searchParams.get("city") ?? "All locations");
  const [fromDate, setFromDate] = useState(searchParams.get("from") ?? "");
  const [toDate, setToDate] = useState(searchParams.get("to") ?? "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") ?? "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") ?? "");
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState("Recommended");
  const [page, setPage] = useState(1);
  const [events, setEvents] = useState<Event[]>([]);
  const [meta, setMeta] = useState({ page: 1, pageSize: 20, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(() => { setLoading(true); setError(""); eventService.list({ q: query, category: category === "All categories" ? undefined : category, city: city === "All locations" ? undefined : city, from: fromDate || undefined, to: toDate || undefined, minPrice: minPrice ? Number(minPrice) : undefined, maxPrice: maxPrice ? Number(maxPrice) : undefined, page, pageSize: 12 }).then((response) => { setEvents(response.data); setMeta(response.meta); }).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat event.")).finally(() => setLoading(false)); }, [category, city, fromDate, maxPrice, minPrice, page, query, toDate]);
  useEffect(() => { const timeout = window.setTimeout(load, 250); return () => window.clearTimeout(timeout); }, [load]);
  const sorted = useMemo(() => [...events].sort((a, b) => sort === "Price: low to high" ? (a.tickets[0]?.price ?? 0) - (b.tickets[0]?.price ?? 0) : sort === "Date: nearest" ? new Date(a.startDate).getTime() - new Date(b.startDate).getTime() : 0), [events, sort]);
  function clearFilters() { setPage(1); setFromDate(""); setToDate(""); setMinPrice(""); setMaxPrice(""); }
  return <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16"><div className="max-w-3xl"><Badge tone="lime">The event guide</Badge><h1 className="mt-5 font-display text-5xl font-bold leading-none tracking-tight sm:text-6xl">Go somewhere<br /><span className="text-coral">interesting.</span></h1><p className="mt-5 max-w-xl text-base leading-7 text-ink/55">Cari event yang bikin penasaran. Filter berdasarkan mood, lokasi, atau tanggal—kemudian sisakan ruang di kalendermu.</p></div><div className="mt-10 rounded-[2rem] border border-line bg-white p-3 shadow-soft"><div className="grid gap-3 lg:grid-cols-[1.4fr_.8fr_.8fr_.75fr_auto]"><div className="relative"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" /><Input value={query} onChange={(event) => { setPage(1); setQuery(event.target.value); }} placeholder="Search event, organizer, place..." className="pl-11" /></div><Select value={category} onChange={(event) => { setPage(1); setCategory(event.target.value); }}>{categories.map((item) => <option key={item}>{item}</option>)}</Select><Select value={city} onChange={(event) => { setPage(1); setCity(event.target.value); }}><option>All locations</option><option>Jakarta</option><option>Bandung</option><option>Yogyakarta</option><option>Bali</option><option>Malang</option></Select><Select value={sort} onChange={(event) => setSort(event.target.value)}><option>Recommended</option><option>Date: nearest</option><option>Price: low to high</option></Select><Button type="button" variant="outline" className="h-11" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((current) => !current)}><SlidersHorizontal className="h-4 w-4" /><span className="hidden xl:inline">More filters</span></Button></div>{filtersOpen ? <div className="mt-3 grid gap-3 border-t border-line px-1 pt-3 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"><label className="grid gap-1.5 text-xs font-semibold text-ink/55">From date<Input type="date" value={fromDate} onChange={(event) => { setPage(1); setFromDate(event.target.value); }} /></label><label className="grid gap-1.5 text-xs font-semibold text-ink/55">To date<Input type="date" value={toDate} onChange={(event) => { setPage(1); setToDate(event.target.value); }} /></label><label className="grid gap-1.5 text-xs font-semibold text-ink/55">Min price<Input type="number" min="0" value={minPrice} onChange={(event) => { setPage(1); setMinPrice(event.target.value); }} placeholder="0" /></label><label className="grid gap-1.5 text-xs font-semibold text-ink/55">Max price<Input type="number" min="0" value={maxPrice} onChange={(event) => { setPage(1); setMaxPrice(event.target.value); }} placeholder="No limit" /></label><Button type="button" variant="ghost" onClick={clearFilters}>Clear filters</Button></div> : null}</div><div className="mt-10 flex items-center justify-between"><p className="text-sm font-semibold text-ink/55"><strong className="text-ink">{meta.total}</strong> events to explore</p><button type="button" className="flex items-center gap-1 text-xs font-bold text-ink/50 transition-colors duration-200 hover:text-ink">Curated for you <ChevronDown className="h-3.5 w-3.5" /></button></div><div className="mt-5">{loading ? <LoadingState label="Memuat event..." /> : error ? <ErrorState message={error} onRetry={load} /> : sorted.length ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{sorted.map((event) => <EventCard key={event.id} event={event} />)}</div> : <EmptyState icon={<Filter className="h-5 w-5" />} title="No events found" description="Coba kata kunci atau filter yang berbeda." />}</div>{meta.totalPages > 1 ? <div className="mt-8 flex items-center justify-center gap-3"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</Button><span className="text-xs font-semibold text-ink/50">Page {page} of {meta.totalPages}</span><Button variant="outline" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>Next</Button></div> : null}</div>;
}

export default function EventsPage() { return <Suspense fallback={<div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><LoadingState label="Memuat event..." /></div>}><EventsPageContent /></Suspense>; }
