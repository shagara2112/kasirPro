import { format } from "date-fns";
import { id as idLocale } from "date-fns/locale";

const idNumber = new Intl.NumberFormat("id-ID");

export function formatRp(amount: number): string {
  return `Rp ${idNumber.format(Math.round(amount || 0))}`
}

// Alias for backward compatibility
export const formatRupiah = formatRp;

export function formatNumber(amount: number): string {
  return idNumber.format(amount || 0);
}

export function formatDate(dateStr: string, pattern = "d MMM yyyy, HH:mm"): string {
  try {
    return format(new Date(dateStr), pattern, { locale: idLocale });
  } catch {
    return dateStr;
  }
}

export function formatDateShort(dateStr: string): string {
  return formatDate(dateStr, "dd/MM/yyyy");
}

export function formatDateInput(dateStr: string): string {
  try {
    return format(new Date(dateStr), "yyyy-MM-dd");
  } catch {
    return "";
  }
}

export function getPaymentLabel(type: string): string {
  const labels: Record<string, string> = {
    cash: "Tunai",
    card: "Kartu",
    qris: "QRIS",
    transfer: "Transfer",
    ewallet: "E-Wallet",
    credit: "Piutang",
  };
  return labels[type?.toLowerCase()] ?? type;
}

export function getOrderTypeLabel(type?: string): string {
  const labels: Record<string, string> = {
    sale: "Penjualan",
    dine_in: "Dine-in",
    takeaway: "Bawa Pulang",
    delivery: "Delivery",
  };
  return labels[type ?? "sale"] ?? "Penjualan";
}
