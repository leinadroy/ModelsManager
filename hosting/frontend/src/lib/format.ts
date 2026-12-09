const idr = new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })

export const formatIDR = (n: number | string | null | undefined) => idr.format(Number(n ?? 0))

export function formatDate(s: string): string {
  const [y, m, d] = s.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Booking times come from the API as "YYYY-MM-DDTHH:mm". */
export function formatRange(start: string, end: string): string {
  const [sd, st] = start.split('T')
  const [ed, et] = end.split('T')
  return sd === ed ? `${formatDate(sd)} ${st}–${et}` : `${formatDate(sd)} ${st} – ${formatDate(ed)} ${et}`
}

export function ageFrom(birth: string | null): number | null {
  if (!birth) return null
  const [y, m, d] = birth.split('-').map(Number)
  if (!y) return null
  const now = new Date()
  let age = now.getFullYear() - y
  if (now.getMonth() + 1 < m || (now.getMonth() + 1 === m && now.getDate() < d)) age--
  return age
}

export const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
