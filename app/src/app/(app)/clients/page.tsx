import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { formatIDR } from "@/lib/format";
import type { Client } from "@/lib/types";
import { ButtonLink, EmptyState, PageHeader } from "@/components/ui";

type Row = Client & { bookings: number; total: number | null };

export default async function ClientsPage() {
  await requireUser();
  const clients = all<Row>(
    `SELECT c.*, COUNT(b.id) bookings,
            SUM(CASE WHEN b.status IN ('confirmed','completed') THEN b.rate END) total
     FROM clients c LEFT JOIN bookings b ON b.client_id = c.id
     GROUP BY c.id ORDER BY COALESCE(c.company, c.name)`,
  );

  return (
    <>
      <PageHeader title="Klien" subtitle={`${clients.length} klien`} actions={<ButtonLink href="/clients/new">+ Tambah klien</ButtonLink>} />
      {clients.length === 0 ? (
        <EmptyState>Belum ada klien.</EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl bg-white ring-1 ring-stone-200">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-stone-200 text-xs uppercase text-stone-500">
              <tr>
                <th className="p-3 font-medium">Perusahaan</th>
                <th className="p-3 font-medium">Kontak</th>
                <th className="p-3 font-medium">Email / telepon</th>
                <th className="p-3 text-right font-medium">Booking</th>
                <th className="p-3 text-right font-medium">Nilai job</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {clients.map((c) => (
                <tr key={c.id} className="hover:bg-stone-50">
                  <td className="p-3 font-medium">
                    <Link href={`/clients/${c.id}`} className="hover:underline">
                      {c.company || "—"}
                    </Link>
                  </td>
                  <td className="p-3">{c.name}</td>
                  <td className="p-3 text-stone-500">{[c.email, c.phone].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="p-3 text-right tabular-nums">{c.bookings}</td>
                  <td className="p-3 text-right tabular-nums">{formatIDR(c.total ?? 0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
