import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { BookingStatus } from "@/lib/types";

const inputCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 shadow-sm outline-none focus:border-stone-500 focus:ring-2 focus:ring-stone-200 disabled:bg-stone-50";

export function Field({
  label,
  hint,
  className,
  ...props
}: { label: string; hint?: string } & ComponentProps<"input">) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>
      <input className={inputCls} {...props} />
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  options,
  className,
  ...props
}: { label: string; options: { value: string | number; label: string }[] } & ComponentProps<"select">) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>
      <select className={inputCls} {...props}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function TextArea({ label, className, ...props }: { label: string } & ComponentProps<"textarea">) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className="mb-1 block text-sm font-medium text-stone-700">{label}</span>
      <textarea className={inputCls} rows={3} {...props} />
    </label>
  );
}

const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition disabled:cursor-not-allowed disabled:opacity-60";
const btnVariants = {
  primary: "bg-stone-900 text-white hover:bg-stone-700",
  secondary: "bg-white text-stone-800 ring-1 ring-stone-300 hover:bg-stone-50",
  danger: "bg-white text-red-700 ring-1 ring-red-200 hover:bg-red-50",
};

export function Button({
  variant = "primary",
  className,
  ...props
}: { variant?: keyof typeof btnVariants } & ComponentProps<"button">) {
  return <button className={`${btnBase} ${btnVariants[variant]} ${className ?? ""}`} {...props} />;
}

export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: { variant?: keyof typeof btnVariants } & ComponentProps<typeof Link>) {
  return <Link className={`${btnBase} ${btnVariants[variant]} ${className ?? ""}`} {...props} />;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-stone-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-xl bg-white p-5 shadow-sm ring-1 ring-stone-200 ${className ?? ""}`}>{children}</div>;
}

const statusStyles: Record<BookingStatus, string> = {
  option: "bg-amber-50 text-amber-800 ring-amber-200",
  confirmed: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  completed: "bg-sky-50 text-sky-800 ring-sky-200",
  cancelled: "bg-stone-100 text-stone-500 ring-stone-200 line-through",
};
const statusLabels: Record<BookingStatus, string> = {
  option: "Option",
  confirmed: "Confirmed",
  completed: "Selesai",
  cancelled: "Batal",
};

export function StatusBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ${statusStyles[status]}`}>
      {statusLabels[status]}
    </span>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <div className="rounded-xl border border-dashed border-stone-300 p-10 text-center text-sm text-stone-500">{children}</div>;
}
