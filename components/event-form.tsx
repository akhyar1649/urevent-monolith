"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type InputHTMLAttributes } from "react";
import { ArrowLeft, ImagePlus, Plus, Save, Trash2, Upload } from "lucide-react";
import { eventService, uploadService } from "@/lib/services";
import type { Event, TicketType } from "@/lib/types";
import { ApiError } from "@/lib/api-client";
import { Button, Card, ErrorState, Input, LoadingState, PageHeader, Select, Spinner, Textarea } from "./ui";

type TicketDraft = TicketType & { isNew?: boolean };
type FormErrors = Record<string, string>;

const DEFAULT_BANNER = "https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=1600&q=85";
const DEFAULT_EVENT_DATE = "2026-10-23";
const DEFAULT_TICKET: TicketDraft = { id: "new-default", eventId: "new", name: "Early Bird", price: 150000, quantity: 500, sold: 0, salesStart: DEFAULT_EVENT_DATE, salesEnd: DEFAULT_EVENT_DATE, maxPurchase: 4, status: "ACTIVE", isNew: true };

function DateInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const { onClick, ...rest } = props;
  return <Input {...rest} type="date" onClick={(event) => { onClick?.(event); (event.currentTarget as HTMLInputElement & { showPicker?: () => void }).showPicker?.(); }} />;
}

function fieldClass(hasError: boolean) {
  return hasError ? "border-coral focus:border-coral focus:ring-coral/10" : undefined;
}

export function EventForm({ eventId }: { eventId?: string }) {
  const router = useRouter();
  const [existing, setExisting] = useState<Event>();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [longDescription, setLongDescription] = useState("");
  const [category, setCategory] = useState("Music");
  const [city, setCity] = useState("Jakarta");
  const [venue, setVenue] = useState("");
  const [date, setDate] = useState(DEFAULT_EVENT_DATE);
  const [bannerKey, setBannerKey] = useState("");
  const [bannerPreview, setBannerPreview] = useState(DEFAULT_BANNER);
  const [ticketTypes, setTicketTypes] = useState<TicketDraft[]>(eventId ? [] : [DEFAULT_TICKET]);
  const [loading, setLoading] = useState(Boolean(eventId));
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});

  useEffect(() => {
    if (!eventId) return;
    const handle = window.setTimeout(() => {
      eventService.listOwned().then((items) => {
        const event = items.find((item) => item.id === eventId);
        if (!event) throw new Error("Event tidak ditemukan.");
        setExisting(event);
        setName(event.name);
        setDescription(event.description);
        setLongDescription(event.longDescription);
        setCategory(event.category);
        setCity(event.city);
        setVenue(event.venue);
        setDate(event.startDate.slice(0, 10));
        setBannerPreview(event.banner);
        setTicketTypes(event.tickets);
      }).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat event.")).finally(() => setLoading(false));
    }, 0);
    return () => window.clearTimeout(handle);
  }, [eventId]);

  function clearFieldError(key: string) {
    setFieldErrors((current) => { if (!current[key]) return current; const next = { ...current }; delete next[key]; return next; });
  }

  function updateTicket(id: string, field: keyof TicketDraft, value: string | number) {
    setTicketTypes((items) => items.map((item) => item.id === id ? { ...item, [field]: ["price", "quantity", "maxPurchase"].includes(field) ? Number(value) : value } : item));
  }

  async function uploadBanner(file?: File) {
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadService.upload(file, "events");
      setBannerKey(uploaded.key);
      setBannerPreview(uploaded.publicUrl ?? URL.createObjectURL(file));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Upload banner gagal.");
    } finally {
      setUploading(false);
    }
  }

  function validate() {
    const next: FormErrors = {};
    if (!name.trim()) next.name = "Nama event wajib diisi.";
    if (!description.trim()) next.description = "Deskripsi singkat wajib diisi.";
    if (!category) next.category = "Kategori wajib dipilih.";
    if (!city) next.city = "Kota wajib dipilih.";
    if (!venue.trim()) next.venue = "Venue wajib diisi.";
    if (!date) next.date = "Tanggal event wajib dipilih.";
    if (!ticketTypes.length) next.ticketTypes = "Tambahkan minimal satu ticket type.";
    ticketTypes.forEach((ticket, index) => {
      const prefix = `ticket-${index}`;
      if (!ticket.name.trim()) next[`${prefix}-name`] = "Nama ticket wajib diisi.";
      if (!Number.isFinite(ticket.price) || ticket.price <= 0) next[`${prefix}-price`] = "Harga harus lebih dari 0.";
      if (!Number.isInteger(ticket.quantity) || ticket.quantity < Math.max(1, ticket.sold + (ticket.reserved ?? 0))) next[`${prefix}-quantity`] = "Jumlah tidak boleh kurang dari stok terpakai.";
      if (!Number.isInteger(ticket.maxPurchase) || ticket.maxPurchase < 1) next[`${prefix}-maxPurchase`] = "Maksimal pembelian minimal 1.";
      if (!ticket.salesStart) next[`${prefix}-salesStart`] = "Tanggal mulai wajib diisi.";
      if (!ticket.salesEnd) next[`${prefix}-salesEnd`] = "Tanggal selesai wajib diisi.";
      if (ticket.salesStart && ticket.salesEnd && new Date(ticket.salesEnd).getTime() < new Date(ticket.salesStart).getTime()) next[`${prefix}-salesEnd`] = "Harus setelah tanggal mulai.";
    });
    setFieldErrors(next);
    if (Object.keys(next).length) setError("Periksa field yang ditandai merah sebelum menyimpan.");
    return !Object.keys(next).length;
  }

  async function submit(nextStatus: "DRAFT" | "PUBLISHED") {
    if (!validate()) return;
    setSaving(true);
    setError("");
    const startDate = `${date}T19:00:00+07:00`;
    const endDate = `${date}T22:00:00+07:00`;
    const tags = [category, "Community"];
    const ticketPayload = (ticket: TicketDraft) => ({ name: ticket.name.trim(), price: ticket.price, quantity: ticket.quantity, salesStart: ticket.salesStart.includes("T") ? ticket.salesStart : `${ticket.salesStart}T00:00:00+07:00`, salesEnd: ticket.salesEnd.includes("T") ? ticket.salesEnd : `${ticket.salesEnd}T23:59:59+07:00`, maxPurchase: ticket.maxPurchase, status: ticket.status });
    try {
      let event = existing;
      if (!event) {
        event = await eventService.create({ name: name.trim(), slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), description: description.trim(), longDescription: longDescription.trim() || description.trim(), category, bannerKey: bannerKey || undefined, startDate, endDate, venue: venue.trim(), city, tags, ticketTypes: ticketTypes.map(ticketPayload) });
      } else {
        event = await eventService.update(event.id, { name: name.trim(), description: description.trim(), longDescription: longDescription.trim(), category, bannerKey: bannerKey || undefined, startDate, endDate, venue: venue.trim(), city, tags });
        for (const ticket of ticketTypes) {
          if (ticket.isNew || ticket.id.startsWith("new-")) await eventService.addTicketType(event.id, ticketPayload(ticket));
          else await eventService.updateTicketType(event.id, ticket.id, ticketPayload(ticket));
        }
      }
      if (nextStatus === "PUBLISHED" && event.status !== "PUBLISHED") await eventService.publish(event.id);
      router.replace(`/organizer/events?toast=${nextStatus === "PUBLISHED" ? "published" : "draft"}`);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : caught instanceof Error ? caught.message : "Event gagal disimpan.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <LoadingState label="Memuat event..." />;
  if (error && eventId && !existing) return <ErrorState message={error} />;

  return <><Link href="/organizer/events" className="mb-7 inline-flex items-center gap-2 text-xs font-bold text-ink/50 transition hover:-translate-x-0.5 hover:text-ink"><ArrowLeft className="h-4 w-4" />Back to events</Link><PageHeader eyebrow={eventId ? "Edit event" : "Create event"} title={eventId ? "Shape the details." : "Bring people together."} description="Detail yang jelas membantu orang memutuskan untuk hadir." /><div className="grid gap-6 lg:grid-cols-[1fr_360px]"><div className="grid gap-6"><Card className="p-5 sm:p-7"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">01 · Basics</p><h2 className="mt-2 font-display text-2xl font-bold">Make it clear.</h2></div><div className="mt-6 grid gap-4"><label className="grid gap-2 text-sm font-semibold text-ink">Event name *<Input aria-invalid={Boolean(fieldErrors.name)} className={fieldClass(Boolean(fieldErrors.name))} value={name} onChange={(event) => { setName(event.target.value); clearFieldError("name"); }} placeholder="e.g. Sunset Sessions Vol. 05" />{fieldErrors.name ? <span className="text-xs font-normal text-coral">{fieldErrors.name}</span> : null}</label><label className="grid gap-2 text-sm font-semibold text-ink">Description *<Textarea aria-invalid={Boolean(fieldErrors.description)} className={fieldClass(Boolean(fieldErrors.description))} value={description} onChange={(event) => { setDescription(event.target.value); clearFieldError("description"); }} placeholder="Tell people why this event is worth showing up for..." />{fieldErrors.description ? <span className="text-xs font-normal text-coral">{fieldErrors.description}</span> : null}</label><label className="grid gap-2 text-sm font-semibold text-ink">Long description <Textarea value={longDescription} onChange={(event) => setLongDescription(event.target.value)} placeholder="Full event information" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="grid gap-2 text-sm font-semibold text-ink">Category *<Select aria-invalid={Boolean(fieldErrors.category)} className={fieldClass(Boolean(fieldErrors.category))} value={category} onChange={(event) => { setCategory(event.target.value); clearFieldError("category"); }}><option>Music</option><option>Conference</option><option>Food & Drink</option><option>Wellness</option><option>Art & Culture</option><option>Community</option><option>Workshop</option><option>Travel</option></Select>{fieldErrors.category ? <span className="text-xs font-normal text-coral">{fieldErrors.category}</span> : null}</label><label className="grid gap-2 text-sm font-semibold text-ink">City *<Select aria-invalid={Boolean(fieldErrors.city)} className={fieldClass(Boolean(fieldErrors.city))} value={city} onChange={(event) => { setCity(event.target.value); clearFieldError("city"); }}><option>Jakarta</option><option>Bandung</option><option>Yogyakarta</option><option>Bali</option><option>Malang</option></Select>{fieldErrors.city ? <span className="text-xs font-normal text-coral">{fieldErrors.city}</span> : null}</label></div><label className="grid gap-2 text-sm font-semibold text-ink">Venue *<Input aria-invalid={Boolean(fieldErrors.venue)} className={fieldClass(Boolean(fieldErrors.venue))} value={venue} onChange={(event) => { setVenue(event.target.value); clearFieldError("venue"); }} placeholder="Venue name and address" />{fieldErrors.venue ? <span className="text-xs font-normal text-coral">{fieldErrors.venue}</span> : null}</label><label className="grid gap-2 text-sm font-semibold text-ink">Event date *<DateInput aria-invalid={Boolean(fieldErrors.date)} className={fieldClass(Boolean(fieldErrors.date))} value={date} onChange={(event) => { setDate(event.target.value); clearFieldError("date"); }} />{fieldErrors.date ? <span className="text-xs font-normal text-coral">{fieldErrors.date}</span> : null}</label></div></Card><Card className={`p-5 sm:p-7 ${fieldErrors.ticketTypes ? "border-coral" : ""}`}><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">02 · Tickets</p><h2 className="mt-2 font-display text-2xl font-bold">Set the room.</h2>{fieldErrors.ticketTypes ? <p className="mt-2 text-xs text-coral">{fieldErrors.ticketTypes}</p> : null}</div><Button type="button" size="sm" variant="outline" onClick={() => { clearFieldError("ticketTypes"); setTicketTypes([...ticketTypes, { id: `new-${Date.now()}`, eventId: existing?.id ?? "new", name: "New ticket type", price: 200000, quantity: 100, sold: 0, salesStart: date, salesEnd: date, maxPurchase: 4, status: "ACTIVE", isNew: true }]); }}><Plus className="h-3.5 w-3.5" />Add ticket type</Button></div><div className="mt-6 grid gap-3">{ticketTypes.map((ticket, index) => { const prefix = `ticket-${index}`; return <div key={ticket.id} className={`rounded-2xl border bg-canvas p-4 ${Object.keys(fieldErrors).some((key) => key.startsWith(prefix)) ? "border-coral" : "border-line"}`}><div className="grid gap-3 sm:grid-cols-2"><label className="grid gap-1.5 text-xs font-semibold text-ink">Ticket name *<Input aria-invalid={Boolean(fieldErrors[`${prefix}-name`])} className={fieldClass(Boolean(fieldErrors[`${prefix}-name`]))} value={ticket.name} onChange={(event) => { updateTicket(ticket.id, "name", event.target.value); clearFieldError(`${prefix}-name`); }} />{fieldErrors[`${prefix}-name`] ? <span className="font-normal text-coral">{fieldErrors[`${prefix}-name`]}</span> : null}</label><label className="grid gap-1.5 text-xs font-semibold text-ink">Price (IDR) *<Input type="number" min="1" aria-invalid={Boolean(fieldErrors[`${prefix}-price`])} className={fieldClass(Boolean(fieldErrors[`${prefix}-price`]))} value={ticket.price} onChange={(event) => { updateTicket(ticket.id, "price", event.target.value); clearFieldError(`${prefix}-price`); }} />{fieldErrors[`${prefix}-price`] ? <span className="font-normal text-coral">{fieldErrors[`${prefix}-price`]}</span> : null}</label><label className="grid gap-1.5 text-xs font-semibold text-ink">Inventory *<Input type="number" min={Math.max(1, ticket.sold + (ticket.reserved ?? 0))} aria-invalid={Boolean(fieldErrors[`${prefix}-quantity`])} className={fieldClass(Boolean(fieldErrors[`${prefix}-quantity`]))} value={ticket.quantity} onChange={(event) => { updateTicket(ticket.id, "quantity", event.target.value); clearFieldError(`${prefix}-quantity`); }} />{fieldErrors[`${prefix}-quantity`] ? <span className="font-normal text-coral">{fieldErrors[`${prefix}-quantity`]}</span> : null}</label><label className="grid gap-1.5 text-xs font-semibold text-ink">Max / order *<Input type="number" min="1" aria-invalid={Boolean(fieldErrors[`${prefix}-maxPurchase`])} className={fieldClass(Boolean(fieldErrors[`${prefix}-maxPurchase`]))} value={ticket.maxPurchase} onChange={(event) => { updateTicket(ticket.id, "maxPurchase", event.target.value); clearFieldError(`${prefix}-maxPurchase`); }} />{fieldErrors[`${prefix}-maxPurchase`] ? <span className="font-normal text-coral">{fieldErrors[`${prefix}-maxPurchase`]}</span> : null}</label><label className="grid gap-1.5 text-xs font-semibold text-ink">Sales start *<DateInput aria-invalid={Boolean(fieldErrors[`${prefix}-salesStart`])} className={fieldClass(Boolean(fieldErrors[`${prefix}-salesStart`]))} value={ticket.salesStart.slice(0, 10)} onChange={(event) => { updateTicket(ticket.id, "salesStart", event.target.value); clearFieldError(`${prefix}-salesStart`); }} />{fieldErrors[`${prefix}-salesStart`] ? <span className="font-normal text-coral">{fieldErrors[`${prefix}-salesStart`]}</span> : null}</label><label className="grid gap-1.5 text-xs font-semibold text-ink">Sales end *<DateInput aria-invalid={Boolean(fieldErrors[`${prefix}-salesEnd`])} className={fieldClass(Boolean(fieldErrors[`${prefix}-salesEnd`]))} value={ticket.salesEnd.slice(0, 10)} onChange={(event) => { updateTicket(ticket.id, "salesEnd", event.target.value); clearFieldError(`${prefix}-salesEnd`); }} />{fieldErrors[`${prefix}-salesEnd`] ? <span className="font-normal text-coral">{fieldErrors[`${prefix}-salesEnd`]}</span> : null}</label></div><div className="mt-3 flex justify-end"><button type="button" aria-label="Remove ticket type" className="flex items-center gap-1.5 rounded-xl p-2 text-xs font-semibold text-coral transition hover:bg-coral/10" onClick={() => setTicketTypes(ticketTypes.filter((item) => item.id !== ticket.id))}><Trash2 className="h-4 w-4" />Remove</button></div></div>; })}</div></Card></div><div className="grid content-start gap-6"><Card className="overflow-hidden"><div className="relative flex aspect-[1.6/1] items-center justify-center bg-ink"><div className="absolute inset-0 opacity-30" style={{ backgroundImage: `url(${bannerPreview})`, backgroundSize: "cover", backgroundPosition: "center" }} /><div className="relative flex flex-col items-center gap-2 text-center text-white"><label className="flex cursor-pointer flex-col items-center gap-2"><div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-lime text-ink"><ImagePlus className="h-5 w-5" /></div><p className="text-sm font-bold">{uploading ? "Uploading..." : "Upload cover image"}</p><p className="text-xs text-white/50">16:9 · JPG, PNG, WEBP</p><input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void uploadBanner(event.target.files?.[0])} /></label></div></div><div className="p-4"><p className="text-xs leading-5 text-ink/45">{bannerKey ? `Uploaded: ${bannerKey}` : "A strong cover makes the first impression."}</p></div></Card><Card className="p-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">Publish status</p>{error ? <p role="alert" className="mt-3 rounded-xl bg-coral/10 p-3 text-xs leading-5 text-coral">{error}</p> : null}<div className="mt-5 grid gap-2"><Button type="button" disabled={saving || uploading} onClick={() => void submit("PUBLISHED")}>{saving ? <Spinner /> : <Upload className="h-4 w-4" />}Save & publish</Button><Button type="button" disabled={saving || uploading} variant="outline" onClick={() => void submit("DRAFT")}><Save className="h-4 w-4" />Save as draft</Button></div></Card></div></div></>;
}
