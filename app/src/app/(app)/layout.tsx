import { requireUser } from "@/lib/auth";
import { NavLinks } from "@/components/NavLinks";
import { logout } from "../login/actions";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();

  return (
    <div className="min-h-screen md:flex">
      <aside className="border-b border-stone-200 bg-stone-50 p-4 md:sticky md:top-0 md:flex md:h-screen md:w-56 md:flex-col md:border-r md:border-b-0">
        <div className="mb-4 px-3">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-stone-500">Model Agency</p>
          <p className="text-lg font-semibold">Manager</p>
        </div>
        <NavLinks />
        <div className="mt-4 border-t border-stone-200 px-3 pt-4 md:mt-auto">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-stone-500">{user.email}</p>
          <form action={logout} className="mt-2">
            <button className="text-xs font-medium text-stone-600 underline hover:text-stone-900">Keluar</button>
          </form>
        </div>
      </aside>
      <main className="flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
