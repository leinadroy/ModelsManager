import Link from "next/link";
import { ActionForm } from "@/components/ActionForm";
import { Button, ButtonLink, Card, Field, SelectField, TextArea } from "@/components/ui";
import { all } from "@/lib/db";
import { BOOKING_STATUSES, type Booking, type FormState } from "@/lib/types";

export function BookingForm({
  action,
  booking,
  defaults,
}: {
  action: (fd: FormData) => Promise<FormState>;
  booking?: Booking;
  defaults?: { model_id?: number; client_id?: number; date?: string };
}) {
  const models = all<{ id: number; name: string; status: string }>(
    "SELECT id, name, status FROM models WHERE status = 'active' OR id = ? ORDER BY name",
    booking?.model_id ?? defaults?.model_id ?? -1,
  );
  const clients = all<{ id: number; name: string; company: string | null }>(
    "SELECT id, name, company FROM clients ORDER BY COALESCE(company, name)",
  );
  const date = defaults?.date;

  return (
    <ActionForm action={action}>
      <Card>
        {clients.length === 0 && (
          <p className="mb-4 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800 ring-1 ring-amber-200">
            Belum ada klien. <Link href="/clients/new" className="underline">Tambah klien dulu</Link>.
          </p>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Model"
            name="model_id"
            required
            defaultValue={booking?.model_id ?? defaults?.model_id ?? ""}
            options={[{ value: "", label: "Pilih model…" }, ...models.map((m) => ({ value: m.id, label: m.name }))]}
          />
          <SelectField
            label="Klien"
            name="client_id"
            required
            defaultValue={booking?.client_id ?? defaults?.client_id ?? ""}
            options={[
              { value: "", label: "Pilih klien…" },
              ...clients.map((c) => ({ value: c.id, label: c.company ? `${c.company} (${c.name})` : c.name })),
            ]}
          />
          <Field label="Judul job" name="title" required placeholder="mis. Photoshoot katalog" defaultValue={booking?.title ?? ""} className="sm:col-span-2" />
          <Field label="Mulai" name="start_at" type="datetime-local" required defaultValue={booking?.start_at ?? (date ? `${date}T09:00` : "")} />
          <Field label="Selesai" name="end_at" type="datetime-local" required defaultValue={booking?.end_at ?? (date ? `${date}T17:00` : "")} />
          <Field label="Lokasi" name="location" defaultValue={booking?.location ?? ""} />
          <Field label="Fee (Rp)" name="rate" type="number" min={0} step={1000} defaultValue={booking?.rate ?? ""} />
          <SelectField
            label="Status"
            name="status"
            defaultValue={booking?.status ?? "option"}
            options={BOOKING_STATUSES}
          />
          <label className="flex items-center gap-2 self-end pb-2 text-sm text-stone-700">
            <input type="checkbox" name="allow_overlap" className="h-4 w-4" />
            Izinkan bentrok jadwal
          </label>
          <TextArea label="Catatan" name="notes" defaultValue={booking?.notes ?? ""} className="sm:col-span-2" />
        </div>
        <div className="mt-6 flex gap-2">
          <Button type="submit">Simpan</Button>
          <ButtonLink href="/bookings" variant="secondary">
            Batal
          </ButtonLink>
        </div>
      </Card>
    </ActionForm>
  );
}
