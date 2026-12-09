const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export function formatIDR(n: number): string {
  return idr.format(n);
}

// Booking times are stored as local "YYYY-MM-DDTHH:mm" strings (from datetime-local inputs).
export function formatDateTime(s: string): string {
  const [date, time] = s.split("T");
  return `${formatDate(date)} ${time ?? ""}`.trim();
}

export function formatDate(s: string): string {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

export function formatRange(start: string, end: string): string {
  const [sd, st] = start.split("T");
  const [ed, et] = end.split("T");
  return sd === ed ? `${formatDate(sd)} ${st}–${et}` : `${formatDateTime(start)} – ${formatDateTime(end)}`;
}

export function ageFrom(birth: string | null): number | null {
  if (!birth) return null;
  const b = new Date(birth);
  if (Number.isNaN(b.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) age--;
  return age;
}

export function str(fd: FormData, key: string): string | null {
  const v = fd.get(key);
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
}

export function int(fd: FormData, key: string): number | null {
  const v = str(fd, key);
  if (v === null) return null;
  const n = Number(v.replace(/[^\d-]/g, ""));
  return Number.isFinite(n) ? Math.round(n) : null;
}
