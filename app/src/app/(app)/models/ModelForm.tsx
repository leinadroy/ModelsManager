import { ActionForm } from "@/components/ActionForm";
import { Button, ButtonLink, Card, Field, SelectField, TextArea } from "@/components/ui";
import { MODEL_CATEGORIES, type FormState, type Model } from "@/lib/types";

export function ModelForm({
  action,
  model,
  cancelHref,
}: {
  action: (fd: FormData) => Promise<FormState>;
  model?: Model;
  cancelHref: string;
}) {
  const v = (k: keyof Model) => (model?.[k] ?? "") as string | number;

  return (
    <ActionForm action={action} className="space-y-4">
      <Card>
        <h2 className="mb-4 font-semibold">Profil</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama lengkap" name="name" required defaultValue={v("name")} className="sm:col-span-2" />
          <SelectField
            label="Gender"
            name="gender"
            defaultValue={v("gender")}
            options={[
              { value: "", label: "—" },
              { value: "female", label: "Perempuan" },
              { value: "male", label: "Laki-laki" },
              { value: "other", label: "Lainnya" },
            ]}
          />
          <Field label="Tanggal lahir" name="birth_date" type="date" defaultValue={v("birth_date")} />
          <SelectField
            label="Kategori"
            name="category"
            defaultValue={v("category")}
            options={[{ value: "", label: "—" }, ...MODEL_CATEGORIES.map((c) => ({ value: c, label: c }))]}
          />
          <SelectField
            label="Status"
            name="status"
            defaultValue={v("status") || "active"}
            options={[
              { value: "active", label: "Aktif" },
              { value: "inactive", label: "Nonaktif" },
            ]}
          />
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">Ukuran</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <Field label="Tinggi (cm)" name="height_cm" type="number" min={50} max={250} defaultValue={v("height_cm")} />
          <Field label="Dada (cm)" name="bust_cm" type="number" min={30} max={200} defaultValue={v("bust_cm")} />
          <Field label="Pinggang (cm)" name="waist_cm" type="number" min={30} max={200} defaultValue={v("waist_cm")} />
          <Field label="Pinggul (cm)" name="hips_cm" type="number" min={30} max={200} defaultValue={v("hips_cm")} />
          <Field label="Ukuran sepatu" name="shoe_size" defaultValue={v("shoe_size")} />
          <Field label="Warna rambut" name="hair_color" defaultValue={v("hair_color")} />
          <Field label="Warna mata" name="eye_color" defaultValue={v("eye_color")} />
        </div>
      </Card>

      <Card>
        <h2 className="mb-4 font-semibold">Kontak</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Telepon" name="phone" type="tel" defaultValue={v("phone")} />
          <Field label="Email" name="email" type="email" defaultValue={v("email")} />
          <Field label="Instagram" name="instagram" placeholder="@username" defaultValue={v("instagram")} />
          <TextArea label="Catatan" name="notes" defaultValue={v("notes")} className="sm:col-span-3" />
        </div>
      </Card>

      <div className="flex gap-2">
        <Button type="submit">Simpan</Button>
        <ButtonLink href={cancelHref} variant="secondary">
          Batal
        </ButtonLink>
      </div>
    </ActionForm>
  );
}
