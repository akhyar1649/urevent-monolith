"use client";

import { useEffect, useState } from "react";
import { Bell, Check, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { profileService } from "@/lib/services";
import { BackButton } from "@/components/back-button";
import { Badge, Button, Card, ErrorState, Field, Input, LoadingState, PageHeader, Spinner } from "@/components/ui";

export default function ProfilePage() {
  const { user, refresh } = useAuth();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { profileService.get().then((profile) => { setName(String(profile.name ?? "")); setPhone(String(profile.phone ?? "")); }).catch((caught) => setError(caught instanceof Error ? caught.message : "Gagal memuat profil.")).finally(() => setLoading(false)); }, []);
  async function save() { setSaving(true); setSaved(false); setError(""); try { await profileService.update({ name, phone: phone || undefined }); await refresh(); setSaved(true); } catch (caught) { setError(caught instanceof Error ? caught.message : "Gagal menyimpan profil."); } finally { setSaving(false); } }
  if (loading) return <div className="mx-auto max-w-5xl px-5 py-20 lg:px-8"><LoadingState label="Memuat profil..." /></div>;
  if (error && !name) return <div className="mx-auto max-w-3xl px-5 py-20"><ErrorState message={error} /></div>;
  return <div className="mx-auto max-w-5xl px-5 py-12 lg:px-8 lg:py-16"><BackButton label="Kembali" /><PageHeader eyebrow="Your account" title="Profile & settings" description="Kelola informasi dasar dan preferensi notifikasi kamu." /><div className="grid gap-6 lg:grid-cols-[280px_1fr]"><Card className="h-fit p-5"><div className="flex flex-col items-center text-center"><div className="flex h-24 w-24 items-center justify-center rounded-[2rem] bg-coral text-3xl font-bold text-white">{(user?.name ?? name).slice(0, 2).toUpperCase()}</div><h2 className="mt-5 font-display text-xl font-bold">{user?.name ?? name}</h2><p className="mt-1 text-xs text-ink/45">{user?.email}</p><Badge tone="lime">{user?.role ?? "CUSTOMER"}</Badge></div><div className="mt-7 grid gap-1 border-t border-line pt-5"><button type="button" className="flex items-center gap-3 rounded-xl bg-ink px-3 py-3 text-left text-sm font-semibold text-white"><UserRound className="h-4 w-4" />Personal details</button><button type="button" className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-ink/55 transition hover:bg-ink/5"><Bell className="h-4 w-4" />Notifications</button><button type="button" className="flex items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-ink/55 transition hover:bg-ink/5"><LockKeyhole className="h-4 w-4" />Security</button></div></Card><div className="grid gap-6"><Card className="p-5 sm:p-7"><div className="flex items-start justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/40">Personal details</p><h2 className="mt-2 font-display text-2xl font-bold">Tell us about you.</h2></div>{saved ? <Check className="h-5 w-5 text-[#32834d]" /> : null}</div><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label="Full name"><Input value={name} onChange={(event) => setName(event.target.value)} /></Field><Field label="Phone number"><div className="relative"><Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" /><Input value={phone} onChange={(event) => setPhone(event.target.value)} className="pl-10" /></div></Field><Field label="Email address" hint="Email tidak dapat diubah dari halaman ini."><div className="relative"><Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" /><Input value={user?.email ?? ""} readOnly className="bg-canvas pl-10" /></div></Field></div>{error ? <p role="alert" className="mt-4 text-xs text-[#b64a36]">{error}</p> : null}<div className="mt-6 flex justify-end"><Button disabled={saving} onClick={() => void save()}>{saving ? <Spinner /> : null}{saving ? "Saving..." : "Save changes"}</Button></div></Card></div></div></div>;
}
