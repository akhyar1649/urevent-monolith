import { Suspense } from "react";
import { AuthCard } from "@/components/auth-card";
export default function ForgotPasswordPage() { return <div className="mx-auto flex min-h-[calc(100vh-72px)] max-w-md items-center px-5 py-12"><Suspense fallback={<div className="h-96 w-full rounded-3xl border border-line bg-white" />}><AuthCard mode="forgot" /></Suspense></div>; }
