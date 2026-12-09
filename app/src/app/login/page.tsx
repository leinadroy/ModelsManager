import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { Button, Field } from "@/components/ui";
import { login } from "./actions";

export default async function LoginPage() {
  if (await getUser()) redirect("/");

  return (
    <main className="flex min-h-screen items-center justify-center bg-stone-100 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-stone-200">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">Model Agency</p>
        <h1 className="mt-1 text-2xl font-semibold text-stone-900">Masuk</h1>
        <ActionForm action={login} className="mt-6 space-y-4">
          <Field label="Email" name="email" type="email" required autoComplete="email" />
          <Field label="Password" name="password" type="password" required autoComplete="current-password" />
          <Button type="submit" className="w-full">
            Masuk
          </Button>
        </ActionForm>
      </div>
    </main>
  );
}
