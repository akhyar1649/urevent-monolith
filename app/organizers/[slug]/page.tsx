"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { EventCard } from "@/components/event-card";
import { Badge, Button, Card, ErrorState, LoadingState } from "@/components/ui";
import { organizerService } from "@/lib/services";
import type { Event, Organizer } from "@/lib/types";

export default function OrganizerProfilePage() {
  const params = useParams<{ slug: string }>();
  const [organizer, setOrganizer] = useState<(Organizer & { events: Event[] })>();
  const [error, setError] = useState("");
  useEffect(() => { if (!params.slug) return; organizerService.getBySlug(params.slug).then(setOrganizer).catch((caught) => setError(caught instanceof Error ? caught.message : "Organizer tidak ditemukan.")); }, [params.slug]);
  if (error) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message={error} /></div>;
  if (!organizer) return <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><LoadingState label="Memuat profil organizer..." /></div>;
  return <div className="mx-auto max-w-7xl px-5 py-12 lg:px-8 lg:py-16"><Card className="overflow-hidden bg-ink text-white"><div className="h-32 bg-gradient-to-r from-lime/30 via-coral/30 to-transparent" /><div className="-mt-12 px-5 pb-8 sm:px-10"><div className="flex flex-col gap-5 sm:flex-row sm:items-end"><div className="flex h-24 w-24 items-center justify-center rounded-3xl border-4 border-ink bg-lime font-display text-3xl font-bold text-ink">{organizer.name.slice(0, 2).toUpperCase()}</div><div className="flex-1"><Badge tone="lime">{organizer.status === "ACTIVE" ? "Verified organizer" : "Suspended"}</Badge><h1 className="mt-3 font-display text-4xl font-bold tracking-tight">{organizer.name}</h1><p className="mt-2 max-w-xl text-sm text-white/55">{organizer.description}</p></div><Button variant="secondary">Follow organizer</Button></div><div className="mt-8 flex flex-wrap gap-6 border-t border-white/10 pt-5 text-xs text-white/45"><span><strong className="text-white">{organizer.events.length}</strong> events hosted</span><span><strong className="text-white">{organizer.contactEmail}</strong></span></div></div></Card><div className="mt-12"><p className="text-xs font-bold uppercase tracking-[0.18em] text-ink/40">The calendar</p><h2 className="mt-3 font-display text-3xl font-bold">Events by {organizer.name}</h2>{organizer.events.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{organizer.events.map((event) => <EventCard key={event.id} event={event} />)}</div> : <div className="mt-6"><p className="text-sm text-ink/50">Organizer ini belum memiliki event aktif.</p></div>}</div></div>;
}
