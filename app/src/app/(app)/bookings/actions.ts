"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { formatRange, int, str } from "@/lib/format";
import { BOOKING_STATUSES, type BookingStatus, type FormState } from "@/lib/types";

const DATETIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

function readBooking(fd: FormData, selfId: number | null) {
  const modelId = int(fd, "model_id");
  const clientId = int(fd, "client_id");
  const title = str(fd, "title");
  const start = str(fd, "start_at");
  const end = str(fd, "end_at");
  const rawStatus = str(fd, "status");
  const status: BookingStatus = BOOKING_STATUSES.some((s) => s.value === rawStatus) ? (rawStatus as BookingStatus) : "option";

  if (!modelId || !get("SELECT id FROM models WHERE id = ?", modelId)) return { error: "Pilih model." };
  if (!clientId || !get("SELECT id FROM clients WHERE id = ?", clientId)) return { error: "Pilih klien." };
  if (!title) return { error: "Judul job wajib diisi." };
  if (!start || !end || !DATETIME.test(start) || !DATETIME.test(end)) return { error: "Waktu mulai dan selesai wajib diisi." };
  if (end <= start) return { error: "Waktu selesai harus setelah waktu mulai." };

  const rate = int(fd, "rate") ?? 0;
  if (rate < 0) return { error: "Fee tidak boleh negatif." };

  // Double-booking check: an active booking (option/confirmed) may not overlap
  // another active booking for the same model unless the user overrides it.
  if ((status === "option" || status === "confirmed") && fd.get("allow_overlap") !== "on") {
    const clashes = all<{ title: string; start_at: string; end_at: string; status: string }>(
      `SELECT title, start_at, end_at, status FROM bookings
       WHERE model_id = ? AND status IN ('option','confirmed') AND start_at < ? AND end_at > ? AND id != ?`,
      modelId,
      end,
      start,
      selfId ?? -1,
    );
    if (clashes.length > 0) {
      const list = clashes.map((c) => `"${c.title}" (${formatRange(c.start_at, c.end_at)}, ${c.status})`).join(", ");
      return { error: `Bentrok jadwal dengan ${list}. Centang "Izinkan bentrok" kalau memang disengaja.` };
    }
  }

  return { values: [modelId, clientId, title, str(fd, "location"), start, end, rate, status, str(fd, "notes")] };
}

export async function createBooking(fd: FormData): Promise<FormState> {
  await requireUser();
  const r = readBooking(fd, null);
  if ("error" in r) return { error: r.error };
  const res = run(
    "INSERT INTO bookings (model_id, client_id, title, location, start_at, end_at, rate, status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    ...r.values,
  );
  redirect(`/bookings/${res.lastInsertRowid}`);
}

export async function updateBooking(id: number, fd: FormData): Promise<FormState> {
  await requireUser();
  const r = readBooking(fd, id);
  if ("error" in r) return { error: r.error };
  run(
    "UPDATE bookings SET model_id = ?, client_id = ?, title = ?, location = ?, start_at = ?, end_at = ?, rate = ?, status = ?, notes = ? WHERE id = ?",
    ...r.values,
    id,
  );
  redirect("/bookings");
}

export async function deleteBooking(id: number): Promise<FormState> {
  await requireUser();
  run("DELETE FROM bookings WHERE id = ?", id);
  redirect("/bookings");
}
