"use client";

import { useState, useTransition, type ReactNode } from "react";
import type { FormState } from "@/lib/types";

/**
 * Submits a form to a Server Action and shows its returned error.
 * Unlike useActionState, this keeps what the user typed when the action fails.
 */
export function ActionForm({
  action,
  children,
  className,
  confirm,
}: {
  action: (formData: FormData) => Promise<FormState | void>;
  children: ReactNode;
  className?: string;
  confirm?: string;
}) {
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const form = e.currentTarget;
        const data = new FormData(form);
        startTransition(async () => {
          const result = await action(data);
          setError(result?.error);
          // Actions that succeed without redirecting (e.g. photo upload) get a cleared form.
          if (!result?.error) form.reset();
        });
      }}
    >
      {error && (
        <div role="alert" className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 ring-1 ring-red-200">
          {error}
        </div>
      )}
      <fieldset disabled={pending} className="contents">
        {children}
      </fieldset>
    </form>
  );
}
