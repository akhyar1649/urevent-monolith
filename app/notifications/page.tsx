"use client";

import { useEffect, useState } from "react";
import { Bell, CheckCircle2, Clock3, MailOpen, Sparkles, Ticket } from "lucide-react";
import { notificationService } from "@/lib/services";
import type { Notification } from "@/lib/types";
import { BackButton } from "@/components/back-button";
import { Badge, Button, Card, EmptyState, ErrorState, LoadingState, PageHeader } from "@/components/ui";

const iconMap = { PAYMENT_SUCCESS: CheckCircle2, TICKET_CREATED: Ticket, EVENT_REMINDER: Clock3, EVENT_CANCELLED: Bell, REFUND_PROCESSED: Bell };

export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = () => { setLoading(true); notificationService.list().then(setNotifications).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat notifikasi.")).finally(() => setLoading(false)); };
  useEffect(() => { const handle = window.setTimeout(load, 0); return () => window.clearTimeout(handle); }, []);
  async function markAll() { await notificationService.markAllRead(); setNotifications((items) => items.map((item) => ({ ...item, read: true }))); }
  async function markOne(id: string) { await notificationService.markRead(id); setNotifications((items) => items.map((item) => item.id === id ? { ...item, read: true } : item)); }
  return <div className="mx-auto max-w-3xl px-5 py-12 lg:px-8 lg:py-16"><BackButton label="Kembali" /><PageHeader eyebrow="Your urevent" title="Notifications" description="Updates penting tentang tiket, pembayaran, dan event yang kamu ikuti." action={<Button onClick={() => void markAll()} variant="outline" size="sm"><MailOpen className="h-4 w-4" />Mark all read</Button>} />{loading ? <LoadingState label="Memuat notifikasi..." /> : error ? <ErrorState message={error} onRetry={load} /> : notifications.length ? <div className="grid gap-3">{notifications.map((notification) => { const Icon = iconMap[notification.type] ?? Bell; return <button type="button" key={notification.id} onClick={() => !notification.read && void markOne(notification.id)} className="text-left"><Card className={`p-4 transition hover:border-ink/30 ${notification.read ? "opacity-70" : "border-ink/20"}`}><div className="flex gap-4"><div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${notification.type === "PAYMENT_SUCCESS" ? "bg-lime" : "bg-ink/5"}`}><Icon className="h-4 w-4" /></div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-3"><div><h2 className="text-sm font-bold">{notification.title}</h2><p className="mt-1 text-sm leading-6 text-ink/55">{notification.description}</p></div>{!notification.read ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-coral" /> : null}</div><div className="mt-3 flex items-center gap-2 text-[11px] text-ink/40"><span>{new Date(notification.createdAt).toLocaleString("id-ID")}</span>{notification.type === "PAYMENT_SUCCESS" ? <Badge tone="success">Important</Badge> : null}</div></div></div></Card></button>; })}</div> : <EmptyState icon={<Bell className="h-5 w-5" />} title="Belum ada notifikasi" description="Kami akan memberi tahu saat ada update penting." />}<div className="mt-8 rounded-3xl bg-lime p-5"><div className="flex gap-3"><Sparkles className="h-5 w-5 shrink-0" /><div><p className="font-display text-lg font-bold">Good things are worth a reminder.</p><p className="mt-1 text-sm leading-6 text-ink/65">Kami akan mengingatkanmu sebelum event dimulai.</p></div></div></div></div>;
}
