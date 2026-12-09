import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import type { Booking } from "@/lib/types";
import { ActionForm } from "@/components/ActionForm";
import { Button, PageHeader, StatusBadge } from "@/components/ui";
import { BookingForm } from "../BookingForm";
import { deleteBooking, updateBooking } from "../actions";

export default async function BookingPage({ params }: PageProps<"/bookings/[id]">) {
  await requireUser();
  const id = Number((await params).id);
  const booking = get<Booking>("SELECT * FROM bookings WHERE id = ?", id);
  if (!booking) notFound();

  return (
    <>
      <PageHeader
        title={booking.title}
        actions={
          <>
            <StatusBadge status={booking.status} />
            <ActionForm action={deleteBooking.bind(null, id)} confirm="Hapus booking ini?">
              <Button variant="danger" type="submit">
                Hapus
              </Button>
            </ActionForm>
          </>
        }
      />
      <BookingForm action={updateBooking.bind(null, id)} booking={booking} />
    </>
  );
}
