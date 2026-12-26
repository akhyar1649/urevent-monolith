"use client";

import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Clock3, LockKeyhole, ShieldCheck } from "lucide-react";
import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { eventService, paymentService, reservationService, orderService } from "@/lib/services";
import type { Event, Reservation } from "@/lib/types";
import { formatDate, formatIDR } from "@/lib/utils";
import { Badge, Button, Card, ErrorState, Field, Input, LoadingState, Spinner } from "@/components/ui";

declare global { interface Window { snap?: { pay: (token: string, options: { onSuccess?: () => void; onPending?: () => void; onError?: () => void; onClose?: () => void }) => void }; } }

async function ensureSnapScript() {
  if (window.snap) return;
  const source = process.env.NEXT_PUBLIC_MIDTRANS_SNAP_URL ?? "https://app.sandbox.midtrans.com/snap/snap.js";
  await new Promise<void>((resolve, reject) => { const script = document.createElement("script"); script.src = source; script.async = true; script.onload = () => resolve(); script.onerror = () => reject(new Error("Midtrans Snap script gagal dimuat.")); document.body.appendChild(script); });
}

function CheckoutPageContent() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const [event, setEvent] = useState<Event>();
  const [ticketId, setTicketId] = useState(searchParams.get("ticket") ?? "");
  const [quantity, setQuantity] = useState(Math.max(1, Number(searchParams.get("qty") ?? 1)));
  const [reservation, setReservation] = useState<Reservation>();
  const [seconds, setSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reserving, setReserving] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [method, setMethod] = useState("QRIS");
  const [phone, setPhone] = useState("");
  const reservationIdRef = useRef<string | undefined>(undefined);

  useEffect(() => { if (!params.id) return; eventService.getBySlug(params.id).then((loaded) => { setEvent(loaded); setTicketId((current) => current || loaded.tickets[0]?.id || ""); }).catch((caught) => setError(caught instanceof Error ? caught.message : "Event tidak ditemukan.")).finally(() => setLoading(false)); }, [params.id]);
  const ticket = event?.tickets.find((item) => item.id === ticketId) ?? event?.tickets[0];
  const total = (ticket?.price ?? 0) * quantity;

  const reserve = useCallback(async (nextTicketId: string, nextQuantity: number) => {
    if (!nextTicketId) return;
    setReserving(true); setError("");
    try {
      if (reservationIdRef.current) await reservationService.cancel(reservationIdRef.current).catch(() => undefined);
      const created = await reservationService.create(nextTicketId, nextQuantity);
      reservationIdRef.current = created.id;
      setReservation(created);
      setSeconds(Math.max(0, Math.ceil((new Date(created.expiresAt).getTime() - Date.now()) / 1000)));
    } catch (caught) {
      setReservation(undefined);
      setError(caught instanceof ApiError ? caught.message : "Ticket tidak tersedia untuk jumlah tersebut.");
    } finally { setReserving(false); }
  }, []);

  useEffect(() => {
    if (!ticket?.id || !user) return;
    const handle = window.setTimeout(() => void reserve(ticket.id, Math.min(quantity, ticket.maxPurchase)), 0);
    return () => window.clearTimeout(handle);
  }, [quantity, reserve, ticket?.id, ticket?.maxPurchase, user]);
  useEffect(() => { const interval = window.setInterval(() => setSeconds(reservation ? Math.max(0, Math.ceil((new Date(reservation.expiresAt).getTime() - Date.now()) / 1000)) : 0), 1000); return () => window.clearInterval(interval); }, [reservation]);
  const timer = useMemo(() => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`, [seconds]);

  function changeQuantity(next: number) { const value = Math.max(1, Math.min(ticket?.maxPurchase ?? 1, next)); setQuantity(value); }
  function changeTicket(next: string) { setTicketId(next); setQuantity(1); }
  async function pay() {
    if (!reservation || seconds <= 0 || reserving) return;
    setProcessing(true); setError("");
    try {
      const order = await orderService.create(reservation.id, method);
      const snap = await paymentService.createSnap(order.id);
      if (snap.mode === "mock") throw new Error("Midtrans belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY dan MIDTRANS_CLIENT_KEY di backend terlebih dahulu.");
      await ensureSnapScript();
      if (!window.snap) throw new Error("Midtrans Snap tidak tersedia.");
      window.snap.pay(snap.snapToken, { onSuccess: () => router.replace(`/payment/success?order=${order.id}`), onPending: () => router.replace(`/payment/success?order=${order.id}`), onError: () => setError("Pembayaran gagal. Silakan coba lagi."), onClose: () => setProcessing(false) });
    } catch (caught) { setError(caught instanceof Error ? caught.message : "Checkout gagal diproses."); setProcessing(false); }
  }

  if (loading) return <div className="mx-auto max-w-6xl px-5 py-20 lg:px-8"><LoadingState label="Menyiapkan checkout..." /></div>;
  if (!event || !ticket) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message={error || "Ticket event tidak ditemukan."} /></div>;
  return <div className="mx-auto max-w-6xl px-5 py-10 lg:px-8 lg:py-14"><Link href={`/events/${event.slug}`} className="inline-flex items-center gap-2 text-xs font-bold text-ink/50"><ArrowLeft className="h-4 w-4" />Back to event</Link><div className="mt-8 grid gap-8 lg:grid-cols-[1fr_370px]"><div><div className="flex flex-wrap items-center justify-between gap-3"><div><Badge tone="lime">Secure checkout</Badge><h1 className="mt-4 font-display text-4xl font-bold tracking-tight">Complete your order.</h1><p className="mt-3 text-sm text-ink/55">{event.name} · {formatDate(event.startDate)}</p></div><div className="flex items-center gap-2 rounded-full bg-coral/10 px-3 py-2 text-xs font-bold text-[#b64a36]"><Clock3 className="h-4 w-4" />{timer}</div></div><Card className="mt-8 p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">01 · Your pass</p><div className="mt-5 grid gap-3">{event.tickets.map((item) => <button key={item.id} onClick={() => changeTicket(item.id)} className={`rounded-2xl border p-4 text-left ${item.id === ticket.id ? "border-ink bg-ink text-white" : "border-line"}`}><div className="flex items-center justify-between gap-3"><div><p className="text-sm font-bold">{item.name}</p><p className={`mt-1 text-xs ${item.id === ticket.id ? "text-white/55" : "text-ink/45"}`}>{item.available ?? item.quantity - item.sold - (item.reserved ?? 0)} available</p></div><strong>{formatIDR(item.price)}</strong></div></button>)}</div><div className="mt-5 flex items-center justify-between rounded-2xl bg-canvas p-3"><span className="text-xs font-bold text-ink/50">Quantity</span><div className="flex items-center gap-3"><button onClick={() => changeQuantity(quantity - 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-white shadow-sm">−</button><span className="w-4 text-center text-sm font-bold">{quantity}</span><button onClick={() => changeQuantity(quantity + 1)} className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-white">+</button></div></div></Card><Card className="mt-5 p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">02 · Buyer details</p><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Name"><Input value={user?.name ?? ""} readOnly /></Field><Field label="Email"><Input value={user?.email ?? ""} readOnly /></Field><Field label="Phone"><Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+62..." /></Field></div></Card><Card className="mt-5 p-5 sm:p-7"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">03 · Payment method</p><div className="mt-5 grid gap-3 sm:grid-cols-2"><button onClick={() => setMethod("QRIS")} className={`rounded-2xl border p-4 text-left ${method === "QRIS" ? "border-ink bg-ink text-white" : "border-line"}`}><p className="text-sm font-bold">QRIS / bank transfer</p><p className="mt-1 text-xs opacity-60">Secure via Midtrans Sandbox</p></button><button onClick={() => setMethod("GOPAY")} className={`rounded-2xl border p-4 text-left ${method === "GOPAY" ? "border-ink bg-ink text-white" : "border-line"}`}><p className="text-sm font-bold">GoPay / e-wallet</p><p className="mt-1 text-xs opacity-60">Available in Snap</p></button></div></Card></div><Card className="h-fit p-5 lg:sticky lg:top-24"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">Order summary</p><h2 className="mt-3 font-display text-2xl font-bold">{event.name}</h2><div className="mt-6 grid gap-3 border-b border-line pb-5 text-sm"><div className="flex justify-between gap-3"><span className="text-ink/55">{ticket.name} × {quantity}</span><strong>{formatIDR(total)}</strong></div><div className="flex justify-between gap-3"><span className="text-ink/55">Service fee</span><span>Included</span></div></div><div className="mt-5 flex items-end justify-between"><span className="text-xs font-semibold text-ink/45">Total</span><strong className="font-display text-2xl">{formatIDR(total)}</strong></div>{error ? <p role="alert" className="mt-5 rounded-2xl bg-coral/10 p-3 text-xs leading-5 text-[#b64a36]">{error}</p> : null}<Button disabled={!reservation || seconds <= 0 || reserving || processing} onClick={() => void pay()} size="lg" className="mt-6 w-full">{processing || reserving ? <Spinner /> : <Check className="h-4 w-4" />} {reserving ? "Reserving..." : processing ? "Opening payment..." : "Pay securely"}</Button><div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-ink/45"><LockKeyhole className="h-3.5 w-3.5" />Payment verified by Midtrans webhook</div></Card></div><div className="mt-6 flex items-center gap-2 text-xs text-ink/45"><ShieldCheck className="h-4 w-4 text-[#32834d]" />Reservation expires in 10 minutes and inventory is protected atomically.</div></div>;
}

export default function CheckoutPage() { return <Suspense fallback={<div className="mx-auto max-w-6xl px-5 py-20 lg:px-8"><LoadingState label="Menyiapkan checkout..." /></div>}><CheckoutPageContent /></Suspense>; }
