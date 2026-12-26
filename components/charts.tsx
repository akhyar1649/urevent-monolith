"use client";

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card } from "./ui";

const sales = [{ month: "Apr", value: 18 }, { month: "Mei", value: 26 }, { month: "Jun", value: 24 }, { month: "Jul", value: 42 }, { month: "Agu", value: 38 }, { month: "Sep", value: 61 }];
const ticketMix = [{ name: "Regular", value: 54 }, { name: "Early Bird", value: 28 }, { name: "VIP", value: 18 }];
const colors = ["#d9f86c", "#ff8066", "#101825"];

export function SalesChart({ compact = false }: { compact?: boolean }) {
  return <Card className={compact ? "p-4" : "p-5"}><div className="mb-5 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Gross revenue</p><p className="mt-1 font-display text-2xl font-bold text-ink">Rp 184,5 jt</p></div><span className="text-xs font-semibold text-[#32834d]">+18.4% vs last month</span></div><div className={compact ? "h-52" : "h-72"}><ResponsiveContainer width="100%" height="100%"><AreaChart data={sales} margin={{ left: -25, right: 8, top: 10, bottom: 0 }}><defs><linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#d9f86c" stopOpacity={0.55} /><stop offset="95%" stopColor="#d9f86c" stopOpacity={0} /></linearGradient></defs><CartesianGrid stroke="#e5e9e2" vertical={false} /><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#7b827e" }} /><YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#7b827e" }} tickFormatter={(value) => `${value}jt`} /><Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #e5e9e2", boxShadow: "0 8px 20px rgba(16,24,37,.08)" }} formatter={(value) => [`Rp ${value} jt`, "Revenue"]} /><Area type="monotone" dataKey="value" stroke="#101825" strokeWidth={2.5} fill="url(#salesFill)" /></AreaChart></ResponsiveContainer></div></Card>;
}

export function TicketMixChart() {
  return <Card className="p-5"><div className="mb-3"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Ticket mix</p><p className="mt-1 font-display text-xl font-bold text-ink">2,948 sold</p></div><div className="flex items-center gap-5"><div className="h-40 w-40"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={ticketMix} dataKey="value" innerRadius={48} outerRadius={68} paddingAngle={4}>{ticketMix.map((entry, index) => <Cell key={entry.name} fill={colors[index]} />)}</Pie><Tooltip /></PieChart></ResponsiveContainer></div><div className="grid gap-3">{ticketMix.map((entry, index) => <div key={entry.name} className="flex items-center gap-2 text-xs"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: colors[index] }} /><span className="text-ink/60">{entry.name}</span><strong>{entry.value}%</strong></div>)}</div></div></Card>;
}

export function CategoryBarChart() {
  const data = [{ name: "Music", value: 74 }, { name: "Food", value: 55 }, { name: "Conference", value: 49 }, { name: "Art", value: 31 }];
  return <Card className="p-5"><div className="mb-4"><p className="text-xs font-bold uppercase tracking-[0.14em] text-ink/45">Sales by category</p><p className="mt-1 font-display text-xl font-bold text-ink">This quarter</p></div><div className="h-56"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ left: 0, right: 10 }}><CartesianGrid stroke="#e5e9e2" horizontal={false} /><XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: "#7b827e" }} /><YAxis type="category" dataKey="name" width={78} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: "#3d4650" }} /><Bar dataKey="value" fill="#101825" radius={[0, 8, 8, 0]} barSize={17} /></BarChart></ResponsiveContainer></div></Card>;
}
