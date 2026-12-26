"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ArrowRight, Eye, EyeOff, Mail, ShieldCheck } from "lucide-react";
import { ApiError, apiRequest, jsonBody } from "@/lib/api-client";
import { roleHome, safeNextPath, useAuth } from "@/lib/auth-context";
import { Button, Card, Field, Input, Spinner } from "./ui";

type AuthMode = "login" | "register" | "forgot" | "reset";

function friendlyError(error: unknown) {
  if (error instanceof ApiError) {
    if (error.status === 401) return "Email atau password tidak sesuai.";
    if (error.status === 409) return "Email tersebut sudah terdaftar.";
    return error.message;
  }
  return "Terjadi kendala. Coba lagi beberapa saat.";
}

export function AuthCard({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [devToken, setDevToken] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isLogin = mode === "login";
  const isRegister = mode === "register";
  const isForgot = mode === "forgot";
  const isReset = mode === "reset";
  const resetToken = searchParams.get("token") ?? "";

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (isRegister && (!/[A-Z]/.test(password) || !/[0-9]/.test(password))) {
      setError("Password harus memiliki minimal satu huruf kapital dan satu angka.");
      return;
    }
    if (isReset && !resetToken) {
      setError("Token reset password tidak ditemukan atau tidak valid.");
      return;
    }
    setSubmitting(true);
    try {
      if (isLogin || isRegister) {
        const response = await apiRequest<{ user: { role: "CUSTOMER" | "ORGANIZER" | "STAFF" | "ADMIN" } }>(isLogin ? "/auth/login" : "/auth/register", { method: "POST", body: jsonBody(isLogin ? { email, password } : { name, email, password, phone: phone || undefined }), retryOnUnauthorized: false, redirectOnUnauthorized: false });
        const currentUser = await refresh();
        const destination = safeNextPath(searchParams.get("next")) ?? roleHome(currentUser?.role ?? response.user.role);
        router.replace(destination);
        router.refresh();
        return;
      }
      if (isForgot) {
        const response = await apiRequest<{ accepted: boolean; devToken?: string }>("/auth/forgot-password", { method: "POST", body: jsonBody({ email }), retryOnUnauthorized: false, redirectOnUnauthorized: false });
        setDevToken(response.devToken ?? null);
        setSuccess("Jika email terdaftar, instruksi reset password sudah diproses.");
        return;
      }
      await apiRequest("/auth/reset-password", { method: "POST", body: jsonBody({ token: resetToken, password }), retryOnUnauthorized: false, redirectOnUnauthorized: false });
      setSuccess("Password berhasil diperbarui. Silakan masuk dengan password baru.");
    } catch (caught) {
      setError(friendlyError(caught));
    } finally {
      setSubmitting(false);
    }
  }

  if (success) return <Card className="p-7 text-center sm:p-9"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-lime"><Mail className="h-6 w-6" /></div><h1 className="mt-6 font-display text-3xl font-bold">{isReset ? "Password updated." : "Check your inbox."}</h1><p className="mt-3 text-sm leading-6 text-ink/55">{success}</p>{devToken ? <Link href={`/reset-password?token=${encodeURIComponent(devToken)}`} className="mt-5 inline-flex rounded-full bg-lime px-4 py-2 text-xs font-bold">Buka halaman reset (development)</Link> : null}<Link href="/login" className="mt-7 inline-flex items-center gap-2 text-sm font-bold underline underline-offset-4">Back to login <ArrowRight className="h-4 w-4" /></Link></Card>;

  return <Card className="p-7 sm:p-9"><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-ink/40"><ShieldCheck className="h-4 w-4 text-[#32834d]" />Secure access</div><h1 className="mt-5 font-display text-3xl font-bold tracking-tight">{isLogin ? "Welcome back." : isRegister ? "Make room for more." : isForgot ? "Forgot your password?" : "Set a new password."}</h1><p className="mt-3 text-sm leading-6 text-ink/55">{isLogin ? "Masuk untuk melihat tiket dan event favoritmu." : isRegister ? "Buat akun gratis dan temukan event yang layak didatangi." : isForgot ? "Masukkan email kamu, kami kirim link untuk reset password." : "Gunakan password baru yang kuat dan mudah kamu ingat."}</p>{isLogin || isRegister ? <><button type="button" disabled className="mt-7 flex h-12 w-full cursor-not-allowed items-center justify-center gap-3 rounded-full border border-line bg-white text-sm font-semibold text-ink/50"><span className="flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white font-bold text-sm"><span className="text-[#4285F4]">G</span></span>Google sign-in segera hadir</button><div className="mt-6 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.16em] text-ink/30"><span className="h-px flex-1 bg-line" />or continue with email<span className="h-px flex-1 bg-line" /></div></> : null}<form onSubmit={submit} className="mt-7 grid gap-4">{isRegister ? <Field label="Full name"><Input required value={name} onChange={(event) => setName(event.target.value)} placeholder="Dimas Pratama" /></Field> : null}{!isReset ? <Field label="Email address"><Input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></Field> : null}{isRegister ? <Field label="Phone number" hint="Opsional"><Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+62 812..." /></Field> : null}{!isForgot ? <Field label="Password" hint={isRegister || isReset ? "Minimal 8 karakter, satu huruf kapital, satu angka." : undefined}><div className="relative"><Input required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} type={showPassword ? "text" : "password"} placeholder="At least 8 characters" className="pr-11" /><button type="button" aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"} onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-ink/35">{showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button></div></Field> : null}{isLogin ? <div className="flex justify-end"><Link href="/forgot-password" className="text-xs font-bold text-ink/55 hover:text-ink">Forgot password?</Link></div> : null}{error ? <p role="alert" className="rounded-2xl bg-coral/10 px-3 py-2 text-xs font-semibold leading-5 text-[#b64a36]">{error}</p> : null}<Button type="submit" disabled={submitting} size="lg" className="mt-2 w-full">{submitting ? <Spinner /> : null}{isLogin ? "Masuk" : isRegister ? "Create account" : isForgot ? "Send reset link" : "Update password"}{!submitting ? <ArrowRight className="h-4 w-4" /> : null}</Button></form>{isLogin ? <p className="mt-6 text-center text-xs text-ink/50">Belum punya akun? <Link href="/register" className="font-bold text-ink underline underline-offset-4">Daftar gratis</Link></p> : isRegister ? <p className="mt-6 text-center text-xs text-ink/50">Sudah punya akun? <Link href="/login" className="font-bold text-ink underline underline-offset-4">Masuk</Link></p> : <p className="mt-6 text-center text-xs text-ink/50"><Link href="/login" className="font-bold text-ink underline underline-offset-4">Back to login</Link></p>}</Card>;
}
