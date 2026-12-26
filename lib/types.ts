export type Role = "CUSTOMER" | "ORGANIZER" | "STAFF" | "ADMIN";
export type EventStatus = "DRAFT" | "PUBLISHED" | "ONGOING" | "COMPLETED" | "CANCELLED";
export type OrderStatus = "PENDING" | "AWAITING_PAYMENT" | "PAID" | "EXPIRED" | "CANCELLED" | "REFUNDED" | "FAILED";
export type TicketStatus = "UNUSED" | "USED";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  avatar?: string;
  phone?: string;
}

export interface Organizer {
  id: string;
  name: string;
  slug: string;
  description: string;
  logo: string;
  contactEmail: string;
  status: "ACTIVE" | "SUSPENDED";
  eventsCount: number;
}

export interface TicketType {
  id: string;
  eventId: string;
  name: string;
  price: number;
  quantity: number;
  sold: number;
  reserved?: number;
  available?: number;
  salesStart: string;
  salesEnd: string;
  maxPurchase: number;
  status: "ACTIVE" | "INACTIVE";
}

export interface Event {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  longDescription: string;
  banner: string;
  startDate: string;
  endDate: string;
  venue: string;
  city: string;
  organizerId: string;
  organizerName: string;
  status: EventStatus;
  attendees: number;
  tickets: TicketType[];
  tags: string[];
}

export interface Reservation {
  id: string;
  eventId: string;
  ticketTypeId: string;
  quantity: number;
  expiresAt: string | number;
  status: "RESERVED" | "EXPIRED" | "PAID";
}

export interface OrderItem {
  ticketTypeId: string;
  name: string;
  quantity: number;
  price: number;
}

export interface Order {
  id: string;
  reference: string;
  eventId: string;
  eventName: string;
  eventDate: string;
  eventVenue: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  paymentMethod: string;
  createdAt: string;
  tickets?: Ticket[];
  payment?: Payment;
}

export interface Payment {
  id: string;
  orderId: string;
  status: "PENDING" | "SUCCESS" | "FAILED" | "EXPIRED";
  method: string;
  paidAt?: string;
}

export interface Ticket {
  id: string;
  code: string;
  orderId: string;
  eventId: string;
  eventName: string;
  ticketType: string;
  holderName: string;
  status: TicketStatus;
  issuedAt: string;
  checkedInAt?: string;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  type: "PAYMENT_SUCCESS" | "TICKET_CREATED" | "EVENT_REMINDER" | "EVENT_CANCELLED" | "REFUND_PROCESSED";
  read: boolean;
  createdAt: string;
}

export interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  status: "SUCCESS" | "WARNING";
}
