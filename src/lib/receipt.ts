import { formatRp, formatDate, getPaymentLabel, getOrderTypeLabel } from "@/lib/format";
import type { Business, Transaction, TransactionItem } from "@/lib/types";

export interface ReceiptSettings {
  showLogo?: boolean;
  showAddress?: boolean;
  showNpwp?: boolean;
  paperSize?: string; // 58mm | 80mm
  copies?: number;
}

export interface ReceiptData {
  business: Pick<Business, "name" | "address" | "phone" | "taxId" | "footerText" | "logo"> & {
    taxRate?: number;
  };
  transaction: Transaction;
  settings?: ReceiptSettings;
  cashierName?: string;
}

function parseModifiers(item: TransactionItem): { name: string; priceDelta: number }[] {
  if (!item.modifiers) return [];
  try {
    return JSON.parse(item.modifiers);
  } catch {
    return [];
  }
}

/**
 * Build a thermal-printer-friendly HTML receipt string for window.print().
 */
export function buildReceiptHTML(data: ReceiptData): string {
  const { business, transaction: t, settings = {}, cashierName } = data;
  const is58 = (settings.paperSize || "80mm") === "58mm";
  const wrapClass = is58 ? "receipt receipt-58" : "receipt";

  const lines: string[] = [];
  lines.push(`<div class="${wrapClass}">`);

  // Header
  if (settings.showLogo !== false && business.logo) {
    lines.push(`<div class="center"><img src="${escapeHTML(business.logo)}" style="max-height:48px" /></div>`);
  }
  lines.push(`<div class="center bold lg">${escapeHTML(business.name)}</div>`);
  if (settings.showAddress !== false && business.address) {
    lines.push(`<div class="center sm">${escapeHTML(business.address)}</div>`);
  }
  if (business.phone) {
    lines.push(`<div class="center sm">Telp: ${escapeHTML(business.phone)}</div>`);
  }
  if (settings.showNpwp && business.taxId) {
    lines.push(`<div class="center sm">NPWP: ${escapeHTML(business.taxId)}</div>`);
  }

  lines.push("<hr />");
  lines.push(`<div class="sm">No: ${escapeHTML(t.invoiceNo)}</div>`);
  lines.push(`<div class="sm">Tgl: ${formatDate(t.date, "dd/MM/yyyy HH:mm")}</div>`);
  if (cashierName) {
    lines.push(`<div class="sm">Kasir: ${escapeHTML(cashierName)}</div>`);
  }
  if (t.customer?.name) {
    lines.push(`<div class="sm">Plgn: ${escapeHTML(t.customer.name)}</div>`);
  }
  if (t.orderType && t.orderType !== "sale") {
    lines.push(`<div class="sm">Tipe: ${getOrderTypeLabel(t.orderType)}</div>`);
  }
  lines.push("<hr />");

  // Items
  lines.push("<table>");
  for (const item of t.items) {
    const mods = parseModifiers(item);
    const unitPrice = item.quantity > 0 ? item.subtotal / item.quantity : item.productPrice;
    lines.push(`<tr><td colspan="2">${escapeHTML(item.productName)}</td></tr>`);
    lines.push(
      `<tr><td class="sm">${item.quantity} ${item.unit} x ${formatRp(unitPrice)}</td><td class="right">${formatRp(item.subtotal)}</td></tr>`
    );
    for (const m of mods) {
      lines.push(
        `<tr><td class="sm">  + ${escapeHTML(m.name)}</td><td class="right sm">${m.priceDelta ? formatRp(m.priceDelta) : ""}</td></tr>`
      );
    }
  }
  lines.push("</table>");
  lines.push("<hr />");

  // Totals
  lines.push(row("Subtotal", formatRp(t.subtotal)));
  if (t.discount > 0) {
    lines.push(row("Diskon", "-" + formatRp(t.discount)));
  }
  if (t.tax > 0) {
    lines.push(row(`Pajak (${t.taxRate || 11}%)`, formatRp(t.tax)));
  }
  if (t.refundAmount > 0) {
    lines.push(row("Refund", "-" + formatRp(t.refundAmount)));
  }
  lines.push(`<hr /><div class="bold right lg">TOTAL: ${formatRp(Math.max(0, t.total - t.refundAmount))}</div>`);

  if (t.status === "credit") {
    lines.push(`<div class="center bold">PIUTANG</div>`);
  } else {
    lines.push(row("Bayar", formatRp(t.paidAmount)));
    if (t.changeAmount > 0) {
      lines.push(row("Kembali", formatRp(t.changeAmount)));
    }
  }
  lines.push(`<div class="sm">Metode: ${getPaymentLabel(t.paymentType)}${t.paymentMethodName ? " (" + escapeHTML(t.paymentMethodName) + ")" : ""}</div>`);

  if (t.note) {
    lines.push("<hr />");
    lines.push(`<div class="sm">Catatan: ${escapeHTML(t.note)}</div>`);
  }

  // Footer
  lines.push("<hr />");
  if (business.footerText) {
    lines.push(`<div class="center sm">${escapeHTML(business.footerText)}</div>`);
  }
  lines.push(`<div class="center sm">Terima kasih atas kunjungan Anda</div>`);
  lines.push(`<div class="center sm">${formatDate(t.date, "dd/MM/yyyy HH:mm")}</div>`);

  lines.push("</div>");
  return lines.join("\n");
}

function row(label: string, value: string): string {
  return `<tr><td>${escapeHTML(label)}</td><td class="right">${value}</td></tr>`;
}

function escapeHTML(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
