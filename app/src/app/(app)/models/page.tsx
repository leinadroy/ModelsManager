import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { all } from "@/lib/db";
import { ageFrom } from "@/lib/format";
import { MODEL_CATEGORIES, type Model } from "@/lib/types";
import { Button, ButtonLink, EmptyState, PageHeader } from "@/components/ui";

type Row = Model & { cover_id: number | null };

export default async function ModelsPage({ searchParams }: PageProps<"/models">) {
  await requireUser();
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const category = typeof sp.category === "string" ? sp.category : "";
  const status = sp.status === "inactive" || sp.status === "all" ? sp.status : "active";

  const where: string[] = [];
  const params: string[] = [];
  if (q) {
    where.push("(m.name LIKE ? OR m.instagram LIKE ?)");
    params.push(`%${q}%`, `%${q}%`);
  }
  if (category) {
    where.push("m.category = ?");
    params.push(category);
  }
  if (status !== "all") {
    where.push("m.status = ?");
    params.push(status);
  }

  const models = all<Row>(
    `SELECT m.*, (SELECT id FROM model_photos p WHERE p.model_id = m.id AND p.is_cover = 1 LIMIT 1) cover_id
     FROM models m ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY m.name`,
    ...params,
  );

  return (
    <>
      <PageHeader title="Model" subtitle={`${models.length} model`} actions={<ButtonLink href="/models/new">+ Tambah model</ButtonLink>} />

      <form className="mb-6 flex flex-wrap gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="Cari nama atau Instagram…"
          className="min-w-48 flex-1 rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
        />
        <select name="category" defaultValue={category} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
          <option value="">Semua kategori</option>
          {MODEL_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <select name="status" defaultValue={status} className="rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm">
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
          <option value="all">Semua status</option>
        </select>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      {models.length === 0 ? (
        <EmptyState>Tidak ada model yang cocok.</EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {models.map((m) => {
            const age = ageFrom(m.birth_date);
            return (
              <Link key={m.id} href={`/models/${m.id}`} className="group overflow-hidden rounded-xl bg-white ring-1 ring-stone-200 hover:ring-stone-400">
                <div className="aspect-[3/4] bg-stone-200">
                  {m.cover_id ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={`/api/photos/${m.cover_id}`} alt={m.name} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-4xl font-semibold text-stone-400">
                      {m.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate font-medium">
                    {m.name}
                    {m.status === "inactive" && <span className="ml-2 text-xs text-stone-400">nonaktif</span>}
                  </p>
                  <p className="truncate text-xs text-stone-500">
                    {[m.category, m.height_cm && `${m.height_cm} cm`, age !== null && `${age} th`].filter(Boolean).join(" · ") || "—"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
