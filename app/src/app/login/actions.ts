"use server";

import { redirect } from "next/navigation";
import { createSession, destroySession } from "@/lib/auth";
import { get } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { str } from "@/lib/format";
import type { FormState } from "@/lib/types";

export async function login(formData: FormData): Promise<FormState> {
  const email = str(formData, "email")?.toLowerCase();
  const password = formData.get("password");
  if (!email || typeof password !== "string" || !password) return { error: "Email dan password wajib diisi." };

  const user = get<{ id: number; password_hash: string }>("SELECT id, password_hash FROM users WHERE email = ?", email);
  if (!user || !verifyPassword(password, user.password_hash)) return { error: "Email atau password salah." };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
