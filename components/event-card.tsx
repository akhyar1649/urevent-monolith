import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, CalendarDays, MapPin } from "lucide-react";
import type { Event } from "@/lib/types";
import { formatDate, formatIDR } from "@/lib/utils";
import { Badge } from "./ui";

export function EventCard({ event, featured = false }: { event: Event; featured?: boolean }) {
  const lowest = Math.min(...event.tickets.map((ticket) => ticket.price));
  return <Link href={`/events/${event.slug}`} className={featured ? "group grid overflow-hidden rounded-[2rem] border border-ink/10 bg-ink text-white shadow-soft md:grid-cols-[1.1fr_0.9fr]" : "group block overflow-hidden rounded-3xl border border-line bg-white transition-all hover:-translate-y-1 hover:shadow-soft"}>
    <div className={featured ? "relative min-h-[280px] md:min-h-[390px]" : "relative aspect-[1.35/1]"}>
      <Image src={event.banner} alt={event.name} fill className="object-cover transition duration-700 group-hover:scale-105" sizes={featured ? "(max-width: 768px) 100vw, 60vw" : "(max-width: 768px) 100vw, 33vw"} />
      <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
      <div className="absolute left-4 top-4 flex gap-2"><Badge tone="lime">{event.category}</Badge>{event.status === "ONGOING" ? <Badge tone="coral">Live now</Badge> : null}</div>
      {featured ? <p className="absolute bottom-5 left-5 text-xs font-semibold uppercase tracking-[0.16em] text-white/70">Next up · {formatDate(event.startDate)}</p> : null}
    </div>
    <div className={featured ? "flex flex-col justify-between p-6 sm:p-8" : "p-5"}>
      <div><div className="mb-3 flex items-center justify-between gap-4 text-xs font-semibold uppercase tracking-[0.13em] text-ink/40"><span>{formatDate(event.startDate)}</span><ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></div><h3 className={featured ? "max-w-sm font-display text-3xl font-bold leading-[1.05] sm:text-4xl" : "font-display text-xl font-bold leading-tight"}>{event.name}</h3><p className={featured ? "mt-4 max-w-md text-sm leading-6 text-white/65" : "mt-3 line-clamp-2 text-sm leading-5 text-ink/55"}>{event.description}</p></div>
      <div className={featured ? "mt-8" : "mt-5"}><div className={featured ? "mb-4 flex flex-wrap gap-2" : "mb-4 flex flex-wrap gap-2"}><span className={"inline-flex items-center gap-1.5 text-xs " + (featured ? "text-white/70" : "text-ink/55")}><MapPin className="h-3.5 w-3.5" />{event.city}</span><span className={"inline-flex items-center gap-1.5 text-xs " + (featured ? "text-white/70" : "text-ink/55")}><CalendarDays className="h-3.5 w-3.5" />{event.tickets.reduce((total, ticket) => total + ticket.quantity - ticket.sold, 0)} spots left</span></div><p className={featured ? "text-sm text-white/60" : "text-xs text-ink/45"}>Mulai dari <strong className={featured ? "text-white" : "text-ink"}>{formatIDR(lowest)}</strong></p></div>
    </div>
  </Link>;
}
