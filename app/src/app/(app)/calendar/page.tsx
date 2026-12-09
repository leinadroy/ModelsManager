import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import type { BookingRow, BookingStatus } from "@/lib/types";
import { ButtonLink, PageHeader } from "@/components/ui";

const pad = (n: number) => String(n).padStart(2, "0");
const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const chip: Record<BookingStatus, string> = {
  option: "bg-amber-100 text-amber-900",
  confirmed: "bg-emerald-100 text-emerald-900",
  completed: "bg-sky-100 text-sky-900",
  cancelled: "bg-stone-100 text-stone-400 line-through",
};

export default async function CalendarPage({ searchParams }: PageProps<"/calendar">) {
  await requireUser();
  const sp = await searchParams;
  const today = new Date();
  const m = typeof sp.m === "string" && /^\d{4}-\d{2}$/.test(sp.m) ? sp.m : `${today.getFullYear()}-${pad(today.getMonth() + 1)}`;
  const modelFilter = typeof sp.model === "string" && /^\d+$/.test(sp.model) ? Number(sp.model) : null;
  const [year, month] = m.split("-").map(Number);

  const first = new Date(year, month - 1, 1);
  const gridStart = new Date(year, month - 1, 1 - ((first.getDay() + 6) % 7)); // Monday
  const lastOfMonth = new Date(year, month, 0);
  const gridEnd = new Date(lastOfMonth.getFullYear(), lastOfMonth.getMonth(), lastOfMonth.getDate() + (7 - ((lastOfMonth.getDay() + 6) % 7)));

  const days: Date[] = [];
  for (let d = new Date(gridStart); d < gridEnd; d.setDate(d.getDate() + 1)) days.push(new Date(d));

  const models = all<{ id: number; name: string }>("SELECT id, name FROM models WHERE status = 'active' ORDER BY name");
  const bookings = all<BookingRow>(
    `SELECT b.*, m.name model_name, c.name client_name, c.company client_company
     FROM bookings b JOIN models m ON m.id = b.model_id JOIN clients c ON c.id = b.client_id
     WHERE b.start_at < ? AND b.end_at >= ? ${modelFilter ? "AND b.model_id = ?" : ""}
     ORDER BY b.start_at`,
    `${ymd(gridEnd)}T00:00`,
    `${ymd(gridStart)}T00:00`,
    ...(modelFilter ? [modelFilter] : []),
  );

  // Put each booking on every day it spans.
  const byDay = new Map<string, BookingRow[]>();
  for (const b of bookings) {
    const startDay = b.start_at.slice(0, 10);
    const endDay = b.end_at.slice(0, 10);
    for (const d of days) {
      const key = ymd(d);
      if (key >= startDay && key <= endDay) byDay.set(key, [...(byDay.get(key) ?? []), b]);
    }
  }

  const shift = (n: number) => {
    const d = new Date(year, month - 1 + n, 1);
    const qs = new URLSearchParams({ m: `${d.getFullYear()}-${pad(d.getMonth() + 1)}` });
    if (modelFilter) qs.set("model", String(modelFilter));
    return `/calendar?${qs}`;
  };
  const todayKey = ymd(today);

  return (
    <>
      <PageHeader
        title={first.toLocaleDateString("id-ID", { month: "long", year: "numeric" })}
        subtitle={`${bookings.length} booking`}
        actions={
          <>
            <ButtonLink href={shift(-1)} variant="secondary" aria-label="Bulan sebelumnya">
              ←
            </ButtonLink>
            <ButtonLink href="/calendar" variant="secondary">
              Hari ini
            </ButtonLink>
            <ButtonLink href={shift(1)} variant="secondary" aria-label="Bulan berikutnya">
              →
            </ButtonLink>
          </>
        }
      />

      <form className="mb-4 flex gap-2">
        <input type="hidden" name="m" value={m} />
        <select name="model" defaultValue={modelFilter ?? ""} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
          <option value="">Semua model</option>
          {models.map((mo) => (
            <option key={mo.id} value={mo.id}>
              {mo.name}
            </option>
          ))}
        </select>
        <button className="rounded-lg bg-white px-4 py-2 text-sm font-medium ring-1 ring-stone-300 hover:bg-stone-50">Filter</button>
      </form>

      <div className="overflow-x-auto">
        <div className="grid min-w-[720px] grid-cols-7 overflow-hidden rounded-xl bg-stone-200 ring-1 ring-stone-200" style={{ gap: 1 }}>
          {["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"].map((d) => (
            <div key={d} className="bg-stone-50 p-2 text-center text-xs font-semibold uppercase text-stone-500">
              {d}
            </div>
          ))}
          {days.map((d) => {
            const key = ymd(d);
            const inMonth = d.getMonth() === month - 1;
            const items = byDay.get(key) ?? [];
            return (
              <div key={key} className={`group min-h-28 p-1.5 ${inMonth ? "bg-white" : "bg-stone-50"}`}>
                <div className="mb-1 flex items-center justify-between">
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-xs tabular-nums ${
                      key === todayKey ? "bg-stone-900 font-semibold text-white" : inMonth ? "text-stone-700" : "text-stone-400"
                    }`}
                  >
                    {d.getDate()}
                  </span>
                  <Link
                    href={`/bookings/new?date=${key}${modelFilter ? `&model=${modelFilter}` : ""}`}
                    className="rounded px-1 text-xs text-stone-400 opacity-0 group-hover:opacity-100 hover:bg-stone-100 hover:text-stone-700 focus:opacity-100"
                    aria-label={`Booking baru ${key}`}
                  >
                    +
                  </Link>
                </div>
                <div className="space-y-1">
                  {items.map((b) => (
                    <Link
                      key={b.id}
                      href={`/bookings/${b.id}`}
                      title={`${b.title} · ${b.model_name} · ${b.client_company || b.client_name}`}
                      className={`block truncate rounded px-1.5 py-0.5 text-xs ${chip[b.status]}`}
                    >
                      {b.start_at.slice(0, 10) === key && <span className="tabular-nums">{b.start_at.slice(11)} </span>}
                      <span className="font-medium">{b.model_name}</span> · {b.title}
                    </Link>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
