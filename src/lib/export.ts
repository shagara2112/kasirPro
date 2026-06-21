/**
 * Convert an array of rows into a CSV string (Excel-compatible, UTF-8 BOM).
 */
export function toCSV(
  rows: Array<Record<string, unknown>>,
  columns?: string[]
): string {
  if (rows.length === 0 && !columns) return "";

  const cols = columns ?? Array.from(
    new Set(rows.flatMap((r) => Object.keys(r)))
  );

  const escape = (val: unknown): string => {
    if (val === null || val === undefined) return "";
    const s = String(val);
    if (s.includes(",") || s.includes('"') || s.includes("\n")) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const header = cols.map(escape).join(",");
  const body = rows
    .map((r) => cols.map((c) => escape(r[c])).join(","))
    .join("\n");

  return `${header}\n${body}`;
}

/**
 * Trigger a browser download of CSV content.
 */
export function downloadCSV(filename: string, rows: Array<Record<string, unknown>>, columns?: string[]): void {
  const csv = "\uFEFF" + toCSV(rows, columns); // BOM for Excel UTF-8
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Trigger a browser download of arbitrary text content.
 */
export function downloadText(filename: string, content: string, mime = "text/plain"): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8;` });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Open a print window with given HTML content (used for receipts/PDF-via-print).
 */
export function printHTML(title: string, bodyHTML: string): void {
  const w = window.open("", "_blank", "width=420,height=640");
  if (!w) {
    alert("Mohon izinkan pop-up untuk mencetak");
    return;
  }
  // Escape title to prevent </title><script> XSS from caller-controlled values
  const safeTitle = title
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
  w.document.open();
  w.document.write(`<!DOCTYPE html><html><head><title>${safeTitle}</title>
  <meta charset="utf-8" />
  <style>
    * { font-family: 'Courier New', monospace; box-sizing: border-box; }
    body { margin: 0; padding: 8px; color: #000; font-size: 12px; }
    .receipt { width: 280px; margin: 0 auto; }
    .receipt-58 { width: 220px; }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: bold; }
    .lg { font-size: 16px; }
    .sm { font-size: 10px; }
    hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
    table { width: 100%; border-collapse: collapse; }
    td { vertical-align: top; padding: 1px 0; }
    .dashed { border-top: 1px dashed #000; margin-top: 6px; padding-top: 6px; }
    @media print { body { padding: 0; } @page { margin: 0; } }
  </style></head><body>${bodyHTML}</body></html>`);
  w.document.close();
  w.focus();
  // Slight delay to ensure content renders before print dialog
  setTimeout(() => {
    w.print();
  }, 300);
}
