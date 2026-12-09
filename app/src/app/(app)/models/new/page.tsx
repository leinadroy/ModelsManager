import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { ModelForm } from "../ModelForm";
import { createModel } from "../actions";

export default async function NewModelPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Tambah model" />
      <ModelForm action={createModel} cancelHref="/models" />
    </>
  );
}
