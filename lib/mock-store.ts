"use client";

import { auditLogs, events as seedEvents, initialOrders, initialTickets, notifications as seedNotifications } from "./mock-data";
import type { Event, Notification, Order, Role, Ticket } from "./types";

const KEY = "urevent-demo-state";

interface DemoState {
  role: Role;
  events: Event[];
  orders: Order[];
  tickets: Ticket[];
  notifications: Notification[];
  auditLogs: typeof auditLogs;
}

const createState = (): DemoState => ({ role: "CUSTOMER", events: seedEvents, orders: initialOrders, tickets: initialTickets, notifications: seedNotifications, auditLogs });

export function getDemoState(): DemoState {
  if (typeof window === "undefined") return createState();
  const saved = window.localStorage.getItem(KEY);
  if (!saved) {
    const fresh = createState();
    window.localStorage.setItem(KEY, JSON.stringify(fresh));
    return fresh;
  }
  try {
    return JSON.parse(saved) as DemoState;
  } catch {
    return createState();
  }
}

export function saveDemoState(state: DemoState) {
  if (typeof window !== "undefined") window.localStorage.setItem(KEY, JSON.stringify(state));
}

export function setDemoRole(role: Role) {
  const state = getDemoState();
  state.role = role;
  saveDemoState(state);
}

export function checkInTicket(code: string): { status: "VALID" | "ALREADY_USED" | "INVALID"; ticket?: Ticket } {
  const state = getDemoState();
  const ticket = state.tickets.find((item) => item.code.toLowerCase() === code.trim().toLowerCase());
  if (!ticket) return { status: "INVALID" };
  if (ticket.status === "USED") return { status: "ALREADY_USED", ticket };
  ticket.status = "USED";
  saveDemoState(state);
  return { status: "VALID", ticket };
}

export function addOrder(order: Order, ticketCount: number) {
  const state = getDemoState();
  state.orders.unshift(order);
  for (let index = 0; index < ticketCount; index += 1) {
    state.tickets.unshift({
      id: `ticket-${Date.now()}-${index}`,
      code: `URV-${order.reference.slice(-6)}-${index + 1}`,
      orderId: order.id,
      eventId: order.eventId,
      eventName: order.eventName,
      ticketType: order.items[0]?.name ?? "General Admission",
      holderName: order.customerName,
      status: "UNUSED",
      issuedAt: new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }),
    });
  }
  saveDemoState(state);
}

export function saveEvent(event: Event) {
  const state = getDemoState();
  const index = state.events.findIndex((item) => item.id === event.id);
  if (index >= 0) state.events[index] = event;
  else state.events.unshift(event);
  saveDemoState(state);
}

export function markNotificationsRead() {
  const state = getDemoState();
  state.notifications.forEach((notification) => { notification.read = true; });
  saveDemoState(state);
}
