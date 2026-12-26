import type { Order } from "./types";
import { formatIDR } from "./utils";

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvValue(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export function downloadOrdersCsv(orders: Order[]) {
  const headers = ["Reference", "Event", "Customer", "Email", "Total", "Status", "Payment method", "Created at", "Tickets"];
  const rows = orders.map((order) => [order.reference, order.eventName, order.customerName, order.customerEmail, order.total, order.status, order.paymentMethod, new Date(order.createdAt).toISOString(), order.items.reduce((sum, item) => sum + item.quantity, 0)]);
  const csv = [headers, ...rows].map((row) => row.map(csvValue).join(",")).join("\r\n");
  downloadBlob(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }), `urevent-orders-${new Date().toISOString().slice(0, 10)}.csv`);
}

type ReportMetrics = { grossRevenue: number; ticketsSold: number; remainingInventory: number; orders: number; paidOrders: number; checkIns: number };

function pdfText(text: string, x: number, y: number, size = 10, bold = false) {
  const safe = text.replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7E]/g, "");
  return `BT /F${bold ? 2 : 1} ${size} Tf ${x} ${y} Td (${safe}) Tj ET`;
}

function pdfRect(x: number, y: number, width: number, height: number, color: string) {
  return `q ${color} rg ${x} ${y} ${width} ${height} re f Q`;
}

function buildPdf(metrics: ReportMetrics) {
  const generatedAt = new Date().toLocaleString("id-ID");
  const conversion = metrics.orders ? `${((metrics.paidOrders / metrics.orders) * 100).toFixed(1)}%` : "0%";
  const commands = [
    pdfRect(0, 0, 595, 842, "0.98 0.98 0.97"),
    pdfRect(0, 770, 595, 72, "0.06 0.09 0.15"),
    pdfText("urevent", 42, 807, 23, true),
    pdfText("ORGANIZER PERFORMANCE REPORT", 42, 784, 9, false),
    pdfText("Generated", 430, 807, 8, false),
    pdfText(generatedAt, 430, 793, 8, false),
    pdfText("Organizer overview", 42, 727, 21, true),
    pdfText("A concise snapshot of revenue, demand, inventory, and check-ins.", 42, 708, 10),
    pdfRect(42, 596, 245, 82, "0.86 0.96 0.55"),
    pdfRect(308, 596, 245, 82, "1.00 0.89 0.85"),
    pdfRect(42, 490, 245, 82, "0.91 0.91 0.93"),
    pdfRect(308, 490, 245, 82, "0.90 0.96 0.91"),
    pdfText("GROSS REVENUE", 58, 653, 8, true),
    pdfText(formatIDR(metrics.grossRevenue), 58, 626, 18, true),
    pdfText("Confirmed paid orders", 58, 608, 9),
    pdfText("TICKETS SOLD", 324, 653, 8, true),
    pdfText(`${metrics.ticketsSold}`, 324, 626, 18, true),
    pdfText("Issued from paid orders", 324, 608, 9),
    pdfText("ORDERS", 58, 547, 8, true),
    pdfText(`${metrics.paidOrders} / ${metrics.orders}`, 58, 520, 18, true),
    pdfText("Paid / total orders", 58, 502, 9),
    pdfText("CHECK-INS", 324, 547, 8, true),
    pdfText(`${metrics.checkIns}`, 324, 520, 18, true),
    pdfText("Verified scans", 324, 502, 9),
    pdfText("OPERATING SUMMARY", 42, 440, 9, true),
    pdfText("Conversion rate", 42, 408, 11),
    pdfText(conversion, 460, 408, 11, true),
    pdfText("Remaining inventory", 42, 378, 11),
    pdfText(`${metrics.remainingInventory} tickets`, 460, 378, 11, true),
    pdfText("Revenue is calculated from orders with server status PAID.", 42, 320, 9),
    pdfText("Payment success is confirmed by the backend webhook, not by browser callback alone.", 42, 304, 9),
    pdfRect(42, 82, 511, 1, "0.82 0.82 0.84"),
    pdfText("urevent · Internal organizer report", 42, 58, 8),
    pdfText("Confidential", 485, 58, 8, true),
  ];
  const content = commands.join("\n");
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>",
    `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
  ];
  let pdf = "%PDF-1.4\n";
  const offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.slice(1).map((offset) => `${String(offset).padStart(10, "0")} 00000 n `).join("\n")}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadOrganizerReport(metrics: ReportMetrics) {
  downloadBlob(buildPdf(metrics), `urevent-organizer-report-${new Date().toISOString().slice(0, 10)}.pdf`);
}
