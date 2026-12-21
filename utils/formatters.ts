import type { BadgeTone } from "@/types/hospital";

export function formatCurrency(
  amount: number,
  currency: "USD" | "EUR" | "GBP" = "USD"
): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return "—";
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(parsed);
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Mr\.|Mrs\.|Ms\.)\s+/i, "")
    .trim()
    .split(/\s+/);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  const ts = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${ts}${rand}`;
}

export function getStatusBadgeTone(status: string): BadgeTone {
  switch (status) {
    case "Available":
    case "Active":
    case "On Duty":
    case "Completed":
    case "Paid":
    case "Discharged":
      return "emerald";
    case "Scheduled":
    case "Checked In":
    case "In Progress":
    case "On Rounds":
    case "Outpatient":
    case "Admitted":
      return "blue";
    case "In Surgery":
    case "High Capacity":
    case "Pending":
    case "Partial":
    case "On Break":
      return "amber";
    case "Critical":
    case "Overdue":
    case "Cancelled":
    case "Maintenance":
      return "rose";
    case "Off Duty":
    case "On Leave":
    default:
      return "slate";
  }
}

export function exportToCsv<T extends object>(
  filename: string,
  rows: T[],
  columns: { key: keyof T; label: string }[]
): void {
  if (typeof window === "undefined" || rows.length === 0) return;

  const escapeValue = (value: unknown): string => {
    const str = String(value ?? "");
    const escaped = str.replace(/"/g, '""');
    return `"${escaped}"`;
  };

  const header = columns.map((col) => escapeValue(col.label)).join(",");
  const body = rows
    .map((row) =>
      columns.map((col) => escapeValue(row[col.key])).join(",")
    )
    .join("\n");

  const blob = new Blob([`${header}\n${body}`], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
