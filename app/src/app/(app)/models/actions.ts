"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get, run, UPLOAD_DIR } from "@/lib/db";
import { int, str } from "@/lib/format";
import type { FormState } from "@/lib/types";

function readModel(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return { error: "Nama wajib diisi." } as const;
  const status = str(fd, "status") === "inactive" ? "inactive" : "active";
  return {
    values: [
      name,
      str(fd, "gender"),
      str(fd, "birth_date"),
      str(fd, "category"),
      status,
      int(fd, "height_cm"),
      int(fd, "bust_cm"),
      int(fd, "waist_cm"),
      int(fd, "hips_cm"),
      str(fd, "shoe_size"),
      str(fd, "hair_color"),
      str(fd, "eye_color"),
      str(fd, "phone"),
      str(fd, "email"),
      str(fd, "instagram"),
      str(fd, "notes"),
    ],
  } as const;
}

const COLUMNS =
  "name, gender, birth_date, category, status, height_cm, bust_cm, waist_cm, hips_cm, shoe_size, hair_color, eye_color, phone, email, instagram, notes";

export async function createModel(fd: FormData): Promise<FormState> {
  await requireUser();
  const r = readModel(fd);
  if ("error" in r) return { error: r.error };
  const res = run(`INSERT INTO models (${COLUMNS}) VALUES (${COLUMNS.split(",").map(() => "?").join(",")})`, ...r.values);
  redirect(`/models/${res.lastInsertRowid}`);
}

export async function updateModel(id: number, fd: FormData): Promise<FormState> {
  await requireUser();
  const r = readModel(fd);
  if ("error" in r) return { error: r.error };
  const set = COLUMNS.split(",").map((c) => `${c.trim()} = ?`).join(", ");
  run(`UPDATE models SET ${set} WHERE id = ?`, ...r.values, id);
  redirect(`/models/${id}`);
}

export async function deleteModel(id: number): Promise<FormState> {
  await requireUser();
  const bookings = get<{ n: number }>("SELECT COUNT(*) n FROM bookings WHERE model_id = ?", id)!.n;
  if (bookings > 0) {
    return { error: `Model ini punya ${bookings} booking. Hapus bookingnya dulu, atau ubah status model jadi nonaktif.` };
  }
  const photos = all<{ file_name: string }>("SELECT file_name FROM model_photos WHERE model_id = ?", id);
  run("DELETE FROM models WHERE id = ?", id);
  await Promise.all(photos.map((p) => fs.rm(path.join(UPLOAD_DIR, p.file_name), { force: true })));
  redirect("/models");
}

const ALLOWED: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX_BYTES = 8 * 1024 * 1024;

export async function uploadPhotos(modelId: number, fd: FormData): Promise<FormState> {
  await requireUser();
  if (!get("SELECT id FROM models WHERE id = ?", modelId)) return { error: "Model tidak ditemukan." };

  const files = fd.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: "Pilih minimal satu foto." };
  for (const f of files) {
    if (!ALLOWED[f.type]) return { error: `${f.name}: hanya JPG, PNG, atau WebP.` };
    if (f.size > MAX_BYTES) return { error: `${f.name}: maksimal 8 MB per foto.` };
  }

  let hasCover = !!get("SELECT id FROM model_photos WHERE model_id = ? AND is_cover = 1", modelId);
  for (const f of files) {
    const fileName = `${randomUUID()}.${ALLOWED[f.type]}`;
    await fs.writeFile(path.join(UPLOAD_DIR, fileName), Buffer.from(await f.arrayBuffer()));
    run("INSERT INTO model_photos (model_id, file_name, is_cover) VALUES (?, ?, ?)", modelId, fileName, hasCover ? 0 : 1);
    hasCover = true;
  }
  revalidatePath(`/models/${modelId}`);
}

export async function setCoverPhoto(modelId: number, photoId: number) {
  await requireUser();
  run("UPDATE model_photos SET is_cover = CASE WHEN id = ? THEN 1 ELSE 0 END WHERE model_id = ?", photoId, modelId);
  revalidatePath(`/models/${modelId}`);
}

export async function deletePhoto(modelId: number, photoId: number) {
  await requireUser();
  const photo = get<{ file_name: string; is_cover: number }>(
    "SELECT file_name, is_cover FROM model_photos WHERE id = ? AND model_id = ?",
    photoId,
    modelId,
  );
  if (!photo) return;
  run("DELETE FROM model_photos WHERE id = ?", photoId);
  await fs.rm(path.join(UPLOAD_DIR, photo.file_name), { force: true });
  if (photo.is_cover) {
    run(
      "UPDATE model_photos SET is_cover = 1 WHERE id = (SELECT id FROM model_photos WHERE model_id = ? ORDER BY id LIMIT 1)",
      modelId,
    );
  }
  revalidatePath(`/models/${modelId}`);
}
