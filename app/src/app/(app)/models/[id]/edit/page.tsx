import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import type { Model } from "@/lib/types";
import { PageHeader } from "@/components/ui";
import { ModelForm } from "../../ModelForm";
import { updateModel } from "../../actions";

export default async function EditModelPage({ params }: PageProps<"/models/[id]/edit">) {
  await requireUser();
  const id = Number((await params).id);
  const model = get<Model>("SELECT * FROM models WHERE id = ?", id);
  if (!model) notFound();

  return (
    <>
      <PageHeader title={`Edit ${model.name}`} />
      <ModelForm action={updateModel.bind(null, id)} model={model} cancelHref={`/models/${id}`} />
    </>
  );
}
