import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { ageFrom, formatDate, formatIDR, formatRange } from "@/lib/format";
import type { BookingRow, Model, Photo } from "@/lib/types";
import { ActionForm } from "@/components/ActionForm";
import { Button, ButtonLink, Card, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { deleteModel, deletePhoto, setCoverPhoto, uploadPhotos } from "../actions";

export default async function ModelDetailPage({ params }: PageProps<"/models/[id]">) {
  await requireUser();
  const id = Number((await params).id);
  const model = get<Model>("SELECT * FROM models WHERE id = ?", id);
  if (!model) notFound();

  const photos = all<Photo>("SELECT * FROM model_photos WHERE model_id = ? ORDER BY is_cover DESC, id", id);
  const bookings = all<BookingRow>(
    `SELECT b.*, m.name model_name, c.name client_name, c.company client_company
     FROM bookings b JOIN models m ON m.id = b.model_id JOIN clients c ON c.id = b.client_id
     WHERE b.model_id = ? ORDER BY b.start_at DESC`,
    id,
  );
  const earned = bookings.filter((b) => b.status === "confirmed" || b.status === "completed").reduce((s, b) => s + b.rate, 0);
  const age = ageFrom(model.birth_date);

  const facts: [string, string | number | null][] = [
    ["Kategori", model.category],
    ["Gender", model.gender === "female" ? "Perempuan" : model.gender === "male" ? "Laki-laki" : model.gender],
    ["Usia", age !== null ? `${age} tahun (${formatDate(model.birth_date!)})` : null],
    ["Tinggi", model.height_cm && `${model.height_cm} cm`],
    ["Ukuran (D-P-P)", [model.bust_cm, model.waist_cm, model.hips_cm].some(Boolean) ? [model.bust_cm ?? "–", model.waist_cm ?? "–", model.hips_cm ?? "–"].join(" / ") : null],
    ["Sepatu", model.shoe_size],
    ["Rambut", model.hair_color],
    ["Mata", model.eye_color],
    ["Telepon", model.phone],
    ["Email", model.email],
    ["Instagram", model.instagram],
  ];

  return (
    <>
      <PageHeader
        title={model.name}
        subtitle={model.status === "inactive" ? "Nonaktif" : "Aktif"}
        actions={
          <>
            <ButtonLink href={`/bookings/new?model=${id}`}>+ Booking</ButtonLink>
            <ButtonLink href={`/models/${id}/edit`} variant="secondary">
              Edit
            </ButtonLink>
            <ActionForm action={deleteModel.bind(null, id)} confirm={`Hapus ${model.name}? Semua fotonya juga terhapus.`}>
              <Button variant="danger" type="submit">
                Hapus
              </Button>
            </ActionForm>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <h2 className="mb-3 font-semibold">Profil</h2>
          <dl className="space-y-2 text-sm">
            {facts.map(([k, val]) => (
              <div key={k} className="flex justify-between gap-4">
                <dt className="text-stone-500">{k}</dt>
                <dd className="text-right font-medium">{val || "—"}</dd>
              </div>
            ))}
          </dl>
          {model.notes && <p className="mt-4 whitespace-pre-wrap border-t border-stone-200 pt-4 text-sm text-stone-600">{model.notes}</p>}
          <div className="mt-4 border-t border-stone-200 pt-4 text-sm">
            <span className="text-stone-500">Total job (confirmed + selesai): </span>
            <span className="font-semibold">{formatIDR(earned)}</span>
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">Portofolio ({photos.length})</h2>
            <ActionForm action={uploadPhotos.bind(null, id)} className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                name="photos"
                accept="image/jpeg,image/png,image/webp"
                multiple
                required
                className="max-w-60 text-sm file:mr-2 file:rounded-lg file:border-0 file:bg-stone-200 file:px-3 file:py-2 file:text-sm"
              />
              <Button type="submit" variant="secondary">
                Upload
              </Button>
            </ActionForm>
          </div>
          {photos.length === 0 ? (
            <EmptyState>Belum ada foto. Upload JPG, PNG, atau WebP (maks. 8 MB per foto).</EmptyState>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((p) => (
                <div key={p.id} className="group relative overflow-hidden rounded-lg bg-stone-200">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/api/photos/${p.id}`} alt="" className="aspect-[3/4] w-full object-cover" />
                  {p.is_cover === 1 && (
                    <span className="absolute top-2 left-2 rounded-full bg-stone-900/80 px-2 py-0.5 text-xs text-white">Cover</span>
                  )}
                  <div className="absolute inset-x-0 bottom-0 flex gap-1 bg-gradient-to-t from-black/70 p-2 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                    {p.is_cover !== 1 && (
                      <form action={setCoverPhoto.bind(null, id, p.id)}>
                        <button className="rounded bg-white/90 px-2 py-1 text-xs font-medium">Jadikan cover</button>
                      </form>
                    )}
                    <form action={deletePhoto.bind(null, id, p.id)}>
                      <button className="rounded bg-white/90 px-2 py-1 text-xs font-medium text-red-700">Hapus</button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <h2 className="mt-8 mb-3 text-lg font-semibold">Riwayat booking</h2>
      {bookings.length === 0 ? (
        <EmptyState>Belum ada booking.</EmptyState>
      ) : (
        <div className="divide-y divide-stone-200 overflow-hidden rounded-xl bg-white ring-1 ring-stone-200">
          {bookings.map((b) => (
            <Link key={b.id} href={`/bookings/${b.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 hover:bg-stone-50">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{b.title}</p>
                <p className="text-sm text-stone-500">{b.client_company || b.client_name}</p>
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
