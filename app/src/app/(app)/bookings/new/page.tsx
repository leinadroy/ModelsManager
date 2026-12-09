import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { BookingForm } from "../BookingForm";
import { createBooking } from "../actions";

export default async function NewBookingPage({ searchParams }: PageProps<"/bookings/new">) {
  await requireUser();
  const sp = await searchParams;
  const num = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? Number(v) : undefined);
  const date = typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date) ? sp.date : undefined;

  return (
    <>
      <PageHeader title="Booking baru" />
      <BookingForm action={createBooking} defaults={{ model_id: num(sp.model), client_id: num(sp.client), date }} />
    </>
  );
}
