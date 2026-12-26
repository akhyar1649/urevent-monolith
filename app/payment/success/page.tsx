import { Suspense } from "react";
import { PaymentSuccessContent } from "@/components/payment-success";

export default function PaymentSuccessPage() {
  return <Suspense fallback={<div className="mx-auto max-w-2xl px-5 py-32 text-center text-sm text-ink/50">Loading your confirmation...</div>}><PaymentSuccessContent /></Suspense>;
}
