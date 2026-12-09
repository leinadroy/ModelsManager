"use server";

import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get, run } from "@/lib/db";
import { str } from "@/lib/format";
import type { FormState } from "@/lib/types";

function readClient(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return null;
  return [name, str(fd, "company"), str(fd, "email"), str(fd, "phone"), str(fd, "notes")];
}

export async function createClient(fd: FormData): Promise<FormState> {
  await requireUser();
  const values = readClient(fd);
  if (!values) return { error: "Nama kontak wajib diisi." };
  const res = run("INSERT INTO clients (name, company, email, phone, notes) VALUES (?, ?, ?, ?, ?)", ...values);
  redirect(`/clients/${res.lastInsertRowid}`);
}

export async function updateClient(id: number, fd: FormData): Promise<FormState> {
  await requireUser();
  const values = readClient(fd);
  if (!values) return { error: "Nama kontak wajib diisi." };
  run("UPDATE clients SET name = ?, company = ?, email = ?, phone = ?, notes = ? WHERE id = ?", ...values, id);
  redirect("/clients");
}

export async function deleteClient(id: number): Promise<FormState> {
  await requireUser();
  const n = get<{ n: number }>("SELECT COUNT(*) n FROM bookings WHERE client_id = ?", id)!.n;
  if (n > 0) return { error: `Klien ini punya ${n} booking. Hapus bookingnya dulu.` };
  run("DELETE FROM clients WHERE id = ?", id);
  redirect("/clients");
}
