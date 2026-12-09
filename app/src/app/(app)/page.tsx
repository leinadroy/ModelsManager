import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all, get, toLocalInput } from "@/lib/db";
import { formatIDR, formatRange } from "@/lib/format";
import type { BookingRow } from "@/lib/types";
import { ButtonLink, Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui";

export default async function Dashboard() {
  await requireUser();
  const now = new Date();
  const nowStr = toLocalInput(now);
  const monthStart = toLocalInput(new Date(now.getFullYear(), now.getMonth(), 1));
  const monthEnd = toLocalInput(new Date(now.getFullYear(), now.getMonth() + 1, 1));
  const weekEnd = toLocalInput(new Date(now.getFullYear(), now.getMonth(), now.getDate() + 8));

  const activeModels = get<{ n: number }>("SELECT COUNT(*) n FROM models WHERE status = 'active'")!.n;
  const clients = get<{ n: number }>("SELECT COUNT(*) n FROM clients")!.n;
  const month = get<{ n: number; revenue: number | null }>(
    `SELECT COUNT(*) n, SUM(CASE WHEN status IN ('confirmed','completed') THEN rate END) revenue
     FROM bookings WHERE start_at >= ? AND start_at < ? AND status != 'cancelled'`,
    monthStart,
    monthEnd,
  )!;
  const options = get<{ n: number }>("SELECT COUNT(*) n FROM bookings WHERE status = 'option' AND end_at >= ?", nowStr)!.n;

  const upcoming = all<BookingRow>(
    `SELECT b.*, m.name model_name, c.name client_name, c.company client_company
     FROM bookings b JOIN models m ON m.id = b.model_id JOIN clients c ON c.id = b.client_id
     WHERE b.end_at >= ? AND b.start_at < ? AND b.status IN ('option','confirmed')
     ORDER BY b.start_at`,
    nowStr,
    weekEnd,
  );

  const stats = [
    { label: "Model aktif", value: activeModels, href: "/models" },
    { label: "Klien", value: clients, href: "/clients" },
    { label: "Booking bulan ini", value: month.n, href: "/calendar" },
    { label: "Option menunggu konfirmasi", value: options, href: "/bookings?status=option" },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={now.toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={<ButtonLink href="/bookings/new">+ Booking baru</ButtonLink>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Link key={s.label} href={s.href}>
            <Card className="h-full hover:ring-stone-300">
              <p className="text-sm text-stone-500">{s.label}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums">{s.value}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="mt-4">
        <p className="text-sm text-stone-500">Pendapatan bulan ini (confirmed + selesai)</p>
        <p className="mt-2 text-3xl font-semibold tabular-nums">{formatIDR(month.revenue ?? 0)}</p>
      </Card>

      <h2 className="mt-8 mb-3 text-lg font-semibold">7 hari ke depan</h2>
      {upcoming.length === 0 ? (
        <EmptyState>Belum ada booking dalam 7 hari ke depan.</EmptyState>
      ) : (
        <div className="divide-y divide-stone-200 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
          {upcoming.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-stone-50">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{b.title}</p>
                <p className="text-sm text-stone-500">
                  {b.model_name} · {b.client_company || b.client_name}
                  {b.location ? ` · ${b.location}` : ""}
                </p>
              </div>
              <p className="text-sm tabular-nums text-stone-600">{formatRange(b.start_at, b.end_at)}</p>
              <StatusBadge status={b.status} />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
