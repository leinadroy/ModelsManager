import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { formatIDR, formatRange } from "@/lib/format";
import type { BookingRow, Client } from "@/lib/types";
import { ActionForm } from "@/components/ActionForm";
import { Button, ButtonLink, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { ClientForm } from "../ClientForm";
import { deleteClient, updateClient } from "../actions";

export default async function ClientPage({ params }: PageProps<"/clients/[id]">) {
  await requireUser();
  const id = Number((await params).id);
  const client = get<Client>("SELECT * FROM clients WHERE id = ?", id);
  if (!client) notFound();

  const bookings = all<BookingRow>(
    `SELECT b.*, m.name model_name, c.name client_name, c.company client_company
     FROM bookings b JOIN models m ON m.id = b.model_id JOIN clients c ON c.id = b.client_id
     WHERE b.client_id = ? ORDER BY b.start_at DESC`,
    id,
  );

  return (
    <>
      <PageHeader
        title={client.company || client.name}
        actions={
          <>
            <ButtonLink href={`/bookings/new?client=${id}`}>+ Booking</ButtonLink>
            <ActionForm action={deleteClient.bind(null, id)} confirm={`Hapus klien ${client.company || client.name}?`}>
              <Button variant="danger" type="submit">
                Hapus
              </Button>
            </ActionForm>
          </>
        }
      />
      <ClientForm action={updateClient.bind(null, id)} client={client} />

      <h2 className="mt-8 mb-3 text-lg font-semibold">Booking</h2>
      {bookings.length === 0 ? (
        <EmptyState>Belum ada booking untuk klien ini.</EmptyState>
      ) : (
        <div className="divide-y divide-stone-200 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
          {bookings.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-stone-50">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{b.title}</p>
                <p className="text-sm text-stone-500">{b.model_name}</p>
              </div>
              <p className="text-sm tabular-nums text-stone-600">{formatRange(b.start_at, b.end_at)}</p>
              <p className="w-32 text-right text-sm tabular-nums">{formatIDR(b.rate)}</p>
              <StatusBadge status={b.status} />
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
