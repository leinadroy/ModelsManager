import { ActionForm } from "@/components/ActionForm";
import { Button, ButtonLink, Card, Field, TextArea } from "@/components/ui";
import type { Client, FormState } from "@/lib/types";

export function ClientForm({ action, client }: { action: (fd: FormData) => Promise<FormState>; client?: Client }) {
  return (
    <ActionForm action={action}>
      <Card>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama kontak" name="name" required defaultValue={client?.name ?? ""} />
          <Field label="Perusahaan / brand" name="company" defaultValue={client?.company ?? ""} />
          <Field label="Email" name="email" type="email" defaultValue={client?.email ?? ""} />
          <Field label="Telepon" name="phone" type="tel" defaultValue={client?.phone ?? ""} />
          <TextArea label="Catatan" name="notes" defaultValue={client?.notes ?? ""} className="sm:col-span-2" />
        </div>
        <div className="mt-6 flex gap-2">
          <Button type="submit">Simpan</Button>
          <ButtonLink href="/clients" variant="secondary">
            Batal
          </ButtonLink>
        </div>
      </Card>
    </ActionForm>
  );
}
