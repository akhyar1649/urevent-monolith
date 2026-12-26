"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, ChevronDown, Compass, LayoutDashboard, Menu, ShieldCheck, Ticket, UserRound, X } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { roleHome, useAuth } from "@/lib/auth-context";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "./ui";

export function Logo({ dark = false }: { dark?: boolean }) {
  return <Link href="/" className={cn("flex items-center gap-2 font-display text-xl font-bold tracking-tight", dark ? "text-white" : "text-ink")}><span className="flex h-7 w-7 items-center justify-center rounded-[9px] bg-lime text-xs font-black text-ink">u</span>urevent</Link>;
}

const roleLabels: Record<Role, string> = { CUSTOMER: "Customer", ORGANIZER: "Organizer", STAFF: "Event Staff", ADMIN: "Admin" };
const organizerLinks = [{ label: "Overview", href: "/organizer", icon: LayoutDashboard }, { label: "My events", href: "/organizer/events", icon: Compass }, { label: "Orders", href: "/organizer/orders", icon: Ticket }, { label: "Analytics", href: "/organizer/analytics", icon: LayoutDashboard }, { label: "Check-in", href: "/organizer/check-in", icon: ShieldCheck }];
const adminLinks = [{ label: "Overview", href: "/admin", icon: LayoutDashboard }, { label: "Users", href: "/admin/users", icon: UserRound }, { label: "Organizers", href: "/admin/organizers", icon: Compass }, { label: "Events", href: "/admin/events", icon: Ticket }, { label: "Transactions", href: "/admin/transactions", icon: Ticket }, { label: "Refunds", href: "/admin/refunds", icon: Ticket }, { label: "Audit logs", href: "/admin/audit-logs", icon: ShieldCheck }, { label: "Reports", href: "/admin/reports", icon: LayoutDashboard }];

function initials(name?: string) { return (name ?? "urevent").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(); }
function firstName(name?: string) { return (name ?? "urevent").trim().split(/\s+/)[0] || "urevent"; }

function PublicNav() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const isActive = (href: string) => href === "/events" ? pathname === "/events" || pathname.startsWith("/events/") : href === "/organizer" ? pathname.startsWith("/organizer") : pathname === href;
  const navItems = [{ label: "Explore events", href: "/events" }, { label: "Panduan pengguna", href: "/guide" }, { label: "How it works", href: "/engineering" }];
  const closeMenu = () => setOpen(false);
  const closeProfile = () => setProfileOpen(false);
  const closeAll = () => { closeMenu(); closeProfile(); };
  async function signOut() { closeAll(); await logout(); router.replace("/"); }

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) closeProfile();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") { closeProfile(); closeMenu(); }
    }
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => { document.removeEventListener("pointerdown", handlePointerDown); document.removeEventListener("keydown", handleKeyDown); };
  }, []);

  const softHover = "transition-all duration-200 ease-out hover:-translate-y-0.5 hover:bg-ink/5 hover:text-ink";
  const mobileNavItems = navItems.filter((item) => item.label !== "Explore events");
  const profileLinks = [{ label: "Profile", href: "/profile" }, { label: "Orders", href: "/orders" }];
  const profileMenu = <div className="absolute right-0 top-[calc(100%+10px)] z-50 w-64 overflow-hidden rounded-2xl border border-line bg-white p-2 shadow-soft" role="menu"><div className="border-b border-line px-3 py-3"><p className="text-sm font-bold text-ink">{user?.name}</p><p className="mt-1 truncate text-xs text-ink/45">{user?.email}</p></div>{profileLinks.map((item) => <Link key={item.href} href={item.href} onClick={closeAll} className="mt-1 flex items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/65 transition-all duration-200 hover:bg-canvas hover:text-ink" role="menuitem">{item.label}</Link>)}{user?.role === "ORGANIZER" ? <Link href={roleHome(user.role)} onClick={closeAll} className="mt-1 flex items-center rounded-xl px-3 py-2.5 text-sm font-semibold text-ink/65 transition-all duration-200 hover:bg-canvas hover:text-ink" role="menuitem">Workspace</Link> : null}<button type="button" onClick={() => void signOut()} className="mt-1 flex w-full items-center rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-coral transition-all duration-200 hover:bg-coral/10" role="menuitem">Keluar</button></div>;

  return <header className="sticky top-0 z-20 border-b border-line/80 bg-canvas/90 backdrop-blur-xl"><div className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-5 lg:px-8"><div className="flex items-center gap-3"><button type="button" onClick={() => setOpen((current) => !current)} aria-label={open ? "Close navigation menu" : "Open navigation menu"} aria-expanded={open} className="rounded-xl p-2 text-ink/70 transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/5 md:hidden">{open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button><Logo /></div><nav className="hidden items-center gap-2 text-sm font-semibold md:flex">{navItems.map((item) => <Link key={item.href} href={item.href} className={cn("rounded-full px-3 py-2", softHover, isActive(item.href) ? "bg-ink text-white hover:bg-ink hover:text-white" : "text-ink/60")}>{item.label}</Link>)}</nav><div ref={profileRef} className="flex items-center gap-2">{user ? <><Link href="/notifications" aria-label="Notifications" className={cn("rounded-full p-2 text-ink/55", softHover)}><Bell className="h-4 w-4" /></Link><div className="relative hidden sm:block"><button type="button" onClick={() => setProfileOpen((current) => !current)} aria-haspopup="menu" aria-expanded={profileOpen} className={cn("flex items-center gap-2 rounded-full border border-line bg-white px-3 py-2 text-xs font-semibold text-ink", softHover)}><span className="flex h-6 w-6 items-center justify-center rounded-full bg-coral text-[10px] font-black text-white">{initials(user.name)}</span><span>{firstName(user.name)}</span><ChevronDown className={cn("h-3.5 w-3.5 text-ink/45 transition-transform duration-200", profileOpen && "rotate-180")} /></button>{profileOpen ? profileMenu : null}</div><div className="relative sm:hidden"><button type="button" onClick={() => setProfileOpen((current) => !current)} aria-label={`Open profile menu for ${firstName(user.name)}`} aria-haspopup="menu" aria-expanded={profileOpen} className={cn("flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-xs font-black text-ink", softHover)}>{firstName(user.name).slice(0, 1).toUpperCase()}</button>{profileOpen ? profileMenu : null}</div></> : <Link href="/login" className={cn("hidden rounded-full px-3 py-2 text-sm font-semibold sm:block", softHover, pathname === "/login" ? "bg-ink text-white hover:bg-ink hover:text-white" : "text-ink/65")}>Masuk</Link>}<Link className="hidden md:inline-flex" href={user ? "/events" : "/register"} onClick={closeAll}><Button size="sm" variant="secondary">{user ? "Explore events" : "Mulai explore"}</Button></Link></div></div>{open ? <div className="border-t border-line bg-canvas px-5 py-4 md:hidden"><nav className="grid gap-2">{mobileNavItems.map((item) => <Link key={item.href} href={item.href} onClick={closeAll} className={cn("rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/5 hover:text-ink", isActive(item.href) ? "bg-ink text-white hover:bg-ink hover:text-white" : "text-ink/65")}>{item.label}</Link>)}{user ? <><Link href="/profile" onClick={closeAll} className="rounded-2xl px-4 py-3 text-sm font-semibold text-ink/65 transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/5 hover:text-ink">Profile · {firstName(user.name)}</Link><Link href="/orders" onClick={closeAll} className="rounded-2xl px-4 py-3 text-sm font-semibold text-ink/65 transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/5 hover:text-ink">Orders</Link><Link href="/notifications" onClick={closeAll} className="rounded-2xl px-4 py-3 text-sm font-semibold text-ink/65 transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/5 hover:text-ink">Notifications</Link><button type="button" onClick={() => void signOut()} className="rounded-2xl px-4 py-3 text-left text-sm font-semibold text-coral transition-all duration-200 hover:-translate-y-0.5 hover:bg-coral/10">Keluar</button></> : <Link href="/login" onClick={closeAll} className={cn("rounded-2xl px-4 py-3 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink/5 hover:text-ink", pathname === "/login" ? "bg-ink text-white hover:bg-ink hover:text-white" : "text-ink/65")}>Masuk</Link>}</nav></div> : null}</header>;
}

function SideNav({ kind, onClose }: { kind: "organizer" | "admin"; onClose?: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const links = kind === "organizer" ? (user?.role === "STAFF" ? organizerLinks.filter((item) => item.href === "/organizer/check-in") : organizerLinks) : adminLinks;
  const router = useRouter();
  async function signOut() { await logout(); router.replace("/login"); }
  return <aside className="flex h-screen min-h-screen w-[248px] flex-col overflow-y-auto bg-ink px-4 py-5 text-white"><div className="flex items-center justify-between px-3"><Logo dark /><button type="button" onClick={onClose} className="rounded-lg p-2 text-white/50 transition hover:bg-white/10 lg:hidden"><X className="h-4 w-4" /></button></div><div className="mt-10 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">{kind === "organizer" ? "Workspace" : "Control room"}</div><nav className="mt-3 grid gap-1">{links.map((item) => { const Icon = item.icon; const active = pathname === item.href || (item.href !== `/${kind}` && pathname.startsWith(item.href)); return <Link key={item.href} href={item.href} onClick={onClose} className={cn("flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition", active ? "bg-lime text-ink" : "text-white/55 hover:bg-white/10 hover:text-white")}><Icon className="h-4 w-4" />{item.label}</Link>; })}</nav><div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4"><p className="text-xs font-semibold text-white/80">Need a hand?</p><p className="mt-1 text-xs leading-5 text-white/40">Read our quick guide or talk to the team.</p><Link href="/engineering" className="mt-3 inline-block text-xs font-bold text-lime transition hover:translate-x-0.5">View playbook →</Link></div><div className="mt-4 border-t border-white/10 px-3 pt-4"><Link href="/profile" onClick={onClose} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/10"><div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-coral text-xs font-bold">{initials(user?.name)}</div><div className="min-w-0"><p className="truncate text-xs font-semibold">{user?.name ?? "urevent user"}</p><p className="truncate text-[10px] text-white/40">{roleLabels[user?.role ?? "CUSTOMER"]}</p></div></Link><button type="button" onClick={() => void signOut()} className="mt-2 px-2 text-left text-xs font-semibold text-white/45 transition hover:translate-x-0.5 hover:text-white">Logout</button></div></aside>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isOrganizer = pathname.startsWith("/organizer");
  const isAdmin = pathname.startsWith("/admin");
  const isProtected = pathname.startsWith("/orders") || pathname.startsWith("/tickets") || pathname.startsWith("/profile") || pathname.startsWith("/notifications") || pathname.startsWith("/checkout") || isOrganizer || isAdmin;
  useEffect(() => {
    if (loading) return;
    if (!user && isProtected) { router.replace(`/login?next=${encodeURIComponent(`${pathname}${window.location.search}`)}`); return; }
    if (user && isAdmin && user.role !== "ADMIN") router.replace(roleHome(user.role));
    if (user && isOrganizer && pathname !== "/organizer/check-in" && !["ORGANIZER", "ADMIN"].includes(user.role)) router.replace(roleHome(user.role));
    if (user && pathname === "/organizer/check-in" && !["ORGANIZER", "STAFF", "ADMIN"].includes(user.role)) router.replace(roleHome(user.role));
  }, [isAdmin, isOrganizer, isProtected, loading, pathname, router, user]);

  if (isProtected && (loading || !user)) return <div className="flex min-h-screen items-center justify-center bg-canvas text-sm text-ink/50">Checking your session...</div>;
  if (isOrganizer || isAdmin) return <div className="min-h-screen bg-canvas lg:flex"><div className={cn("fixed inset-y-0 left-0 z-40 transition-transform lg:sticky lg:inset-y-auto lg:top-0 lg:h-screen lg:translate-x-0", sidebarOpen ? "translate-x-0" : "-translate-x-full")}><SideNav kind={isAdmin ? "admin" : "organizer"} onClose={() => setSidebarOpen(false)} /></div>{sidebarOpen ? <button type="button" aria-label="Close sidebar" className="fixed inset-0 z-30 bg-ink/50 lg:hidden" onClick={() => setSidebarOpen(false)} /> : null}<div className="min-w-0 flex-1"><div className="flex h-[72px] items-center justify-between border-b border-line bg-white/70 px-5 backdrop-blur-xl lg:px-8"><button type="button" onClick={() => setSidebarOpen(true)} className="rounded-xl p-2 text-ink/60 transition hover:bg-ink/5 lg:hidden"><Menu className="h-5 w-5" /></button><div className="hidden items-center gap-2 text-xs text-ink/40 sm:flex"><span>Workspace</span><span>/</span><span className="font-semibold text-ink">{isAdmin ? "Admin" : "Organizer"}</span></div><div className="ml-auto flex items-center gap-3"><Link href="/notifications" aria-label="Notifications" className="relative rounded-full p-2 text-ink/50 transition hover:bg-ink/5"><Bell className="h-4 w-4" /><span className="absolute right-1 top-1 h-1.5 w-1.5 rounded-full bg-coral" /></Link></div></div><main className="mx-auto max-w-[1440px] px-5 py-8 lg:px-8">{children}</main></div></div>;
  return <div className="min-h-screen bg-canvas"><PublicNav /><main>{children}</main><footer className="border-t border-line bg-white"><div className="mx-auto flex max-w-7xl flex-col gap-5 px-5 py-8 text-xs text-ink/45 sm:flex-row sm:items-center sm:justify-between lg:px-8"><Logo /><p>© 2026 urevent. Events worth showing up for.</p><div className="flex gap-4"><Link href="/engineering" className="hover:text-ink">Built for trust</Link><Link href="/profile" className="hover:text-ink">Account</Link></div></div></footer></div>;
}
