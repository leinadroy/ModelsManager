import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ClientForm } from "../ClientForm";
import { createClient } from "../actions";

export default async function NewClientPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Tambah klien" />
      <ClientForm action={createClient} />
    </>
  );
}
