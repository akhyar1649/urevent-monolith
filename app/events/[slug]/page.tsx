"use client";

import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { EventDetail } from "@/components/event-detail";
import { ErrorState, LoadingState } from "@/components/ui";
import { eventService } from "@/lib/services";
import type { Event } from "@/lib/types";

export default function EventDetailPage() {
  const params = useParams<{ slug: string }>();
  const [event, setEvent] = useState<Event>();
  const [error, setError] = useState("");
  useEffect(() => { if (!params.slug) return; eventService.getBySlug(params.slug).then(setEvent).catch((caught) => setError(caught instanceof Error ? caught.message : "Event tidak ditemukan.")); }, [params.slug]);
  if (error) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message={error} /></div>;
  if (!event) return <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8"><LoadingState label="Memuat detail event..." /></div>;
  return <EventDetail event={event} />;
}
