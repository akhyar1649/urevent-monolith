import type { Metadata } from "next";
import "./globals.css";
import { AppShell } from "@/components/app-shell";
import { AuthProvider } from "@/lib/auth-context";

export const metadata: Metadata = {
  title: "urevent — Events worth showing up for",
  description: "Temukan event yang layak kamu datangi dan kelola acara tanpa ribet.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="id"><body><AuthProvider><AppShell>{children}</AppShell></AuthProvider></body></html>;
}
