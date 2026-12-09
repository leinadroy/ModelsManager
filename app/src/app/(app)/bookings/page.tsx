import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all, toLocalInput } from "@/lib/db";
import { formatIDR, formatRange } from "@/lib/format";
import { BOOKING_STATUSES, type BookingRow } from "@/lib/types";
import { ButtonLink, EmptyState, PageHeader, StatusBadge } from "@/components/ui";

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  await requireUser();
  const sp = await searchParams;
  const status = BOOKING_STATUSES.some((s) => s.value === sp.status) ? (sp.status as string) : "";
  const when = sp.when === "past" || sp.when === "all" ? sp.when : "upcoming";
  const now = toLocalInput(new Date());

  const where: string[] = [];
  const params: string[] = [];
  if (status) {
    where.push("b.status = ?");
    params.push(status);
  }
  if (when === "upcoming") {
    where.push("b.end_at >= ?");
    params.push(now);
  } else if (when === "past") {
    where.push("b.end_at < ?");
    params.push(now);
  }

  const bookings = all<BookingRow>(
    `SELECT b.*, m.name model_name, c.name client_name, c.company client_company
     FROM bookings b JOIN models m ON m.id = b.model_id JOIN clients c ON c.id = b.client_id
     ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
     ORDER BY b.start_at ${when === "upcoming" ? "ASC" : "DESC"}`,
    ...params,
  );
  const total = bookings.filter((b) => b.status !== "cancelled").reduce((s, b) => s + b.rate, 0);

  const tab = (label: string, value: string) => {
    const qs = new URLSearchParams({ when: value, ...(status ? { status } : {}) });
    return (
      <Link
        key={value}
        href={`/bookings?${qs}`}
        className={`rounded-lg px-3 py-1.5 text-sm font-medium ${when === value ? "bg-stone-900 text-white" : "text-stone-600 hover:bg-stone-200"}`}
      >
        {label}
      </Link>
    );
  };
  const statusLink = (label: string, value: string) => {
    const qs = new URLSearchParams({ when, ...(value ? { status: value } : {}) });
    return (
      <Link
        key={value || "all"}
        href={`/bookings?${qs}`}
        className={`rounded-full px-3 py-1 text-xs font-medium ring-1 ${status === value ? "bg-stone-900 text-white ring-stone-900" : "bg-white text-stone-600 ring-stone-300"}`}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <PageHeader
        title="Booking"
        subtitle={`${bookings.length} booking · ${formatIDR(total)}`}
        actions={<ButtonLink href="/bookings/new">+ Booking baru</ButtonLink>}
      />
      <div className="mb-3 flex flex-wrap gap-1">
        {tab("Akan datang", "upcoming")}
        {tab("Lewat", "past")}
        {tab("Semua", "all")}
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        {statusLink("Semua status", "")}
        {BOOKING_STATUSES.map((s) => statusLink(s.label, s.value))}
      </div>

      {bookings.length === 0 ? (
        <EmptyState>Tidak ada booking.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="p-3 font-medium">Waktu</th>
                <th className="p-3 font-medium">Job</th>
                <th className="p-3 font-medium">Model</th>
                <th className="p-3 font-medium">Klien</th>
                <th className="p-3 text-right font-medium">Fee</th>
                <th className="p-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bookings.map((b) => (
                <tr key={b.id} className="hover:bg-stone-50">
                  <td className="p-3 whitespace-nowrap tabular-nums text-stone-600">{formatRange(b.start_at, b.end_at)}</td>
                  <td className="p-3 font-medium">
                    <Link href={`/bookings/${b.id}`} className="hover:underline">
                      {b.title}
                    </Link>
                    {b.location && <span className="block text-xs font-normal text-stone-500">{b.location}</span>}
                  </td>
                  <td className="p-3">
                    <Link href={`/models/${b.model_id}`} className="hover:underline">
                      {b.model_name}
                    </Link>
                  </td>
                  <td className="p-3">{b.client_company || b.client_name}</td>
                  <td className="p-3 text-right tabular-nums">{formatIDR(b.rate)}</td>
                  <td className="p-3">
                    <StatusBadge status={b.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
