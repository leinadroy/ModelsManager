<script lang="ts">
  import { untrack } from 'svelte'
  import { api, errorText, formData } from '../lib/api.svelte'
  import { go } from '../lib/router.svelte'
  import { MODEL_CATEGORIES, type Model } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  let { id }: { id?: number } = $props()

  let model = $state<Partial<Model>>({ status: 'active' })
  let loaded = $state(false)
  let error = $state('')
  let busy = $state(false)

  // Pages remount on every route change (see App.svelte), so id is read once.
  function load(id?: number) {
    if (!id) {
      loaded = true
      return
    }
    api
      .get<{ model: Model }>(`models/${id}`)
      .then((d) => {
        model = d.model
        loaded = true
      })
      .catch((e) => (error = errorText(e)))
  }
  load(untrack(() => id))

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      const data = formData(e.currentTarget as HTMLFormElement)
      const res = await api.post<{ id: number }>(id ? `models/${id}/update` : 'models', data)
      go(`/models/${res.id}`)
    } catch (err) {
      error = errorText(err)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      busy = false
    }
  }

  const v = (k: keyof Model) => (model[k] ?? '') as string | number
</script>

<PageHeader title={id ? `Edit ${model.name ?? ''}` : 'Tambah model'} />

{#if !loaded}
  {#if error}<div class="alert">{error}</div>{:else}<div class="loading">Memuat…</div>{/if}
{:else}
  <form onsubmit={submit}>
    {#if error}<div class="alert" role="alert">{error}</div>{/if}
    <fieldset disabled={busy}>
      <div class="card">
        <h2>Profil</h2>
        <div class="grid cols-2">
          <label class="field span-2"><span>Nama lengkap</span><input name="name" required value={v('name')} /></label>
          <label class="field"><span>Gender</span>
            <select name="gender" value={v('gender')}>
              <option value="">—</option><option value="female">Perempuan</option><option value="male">Laki-laki</option><option value="other">Lainnya</option>
            </select>
          </label>
          <label class="field"><span>Tanggal lahir</span><input name="birth_date" type="date" value={v('birth_date')} /></label>
          <label class="field"><span>Kategori</span>
            <select name="category" value={v('category')}>
              <option value="">—</option>
              {#each MODEL_CATEGORIES as c (c)}<option>{c}</option>{/each}
            </select>
          </label>
          <label class="field"><span>Status</span>
            <select name="status" value={v('status') || 'active'}>
              <option value="active">Aktif</option><option value="inactive">Nonaktif</option>
            </select>
          </label>
        </div>
      </div>

      <div class="card">
        <h2>Ukuran</h2>
        <div class="grid cols-4">
          <label class="field"><span>Tinggi (cm)</span><input name="height_cm" type="number" min="50" max="250" value={v('height_cm')} /></label>
          <label class="field"><span>Dada (cm)</span><input name="bust_cm" type="number" min="30" max="200" value={v('bust_cm')} /></label>
          <label class="field"><span>Pinggang (cm)</span><input name="waist_cm" type="number" min="30" max="200" value={v('waist_cm')} /></label>
          <label class="field"><span>Pinggul (cm)</span><input name="hips_cm" type="number" min="30" max="200" value={v('hips_cm')} /></label>
          <label class="field"><span>Ukuran sepatu</span><input name="shoe_size" value={v('shoe_size')} /></label>
          <label class="field"><span>Warna rambut</span><input name="hair_color" value={v('hair_color')} /></label>
          <label class="field"><span>Warna mata</span><input name="eye_color" value={v('eye_color')} /></label>
        </div>
      </div>

      <div class="card">
        <h2>Kontak</h2>
        <div class="grid cols-3">
          <label class="field"><span>Telepon</span><input name="phone" type="tel" value={v('phone')} /></label>
          <label class="field"><span>Email</span><input name="email" type="email" value={v('email')} /></label>
          <label class="field"><span>Instagram</span><input name="instagram" placeholder="@username" value={v('instagram')} /></label>
          <label class="field span-3"><span>Bio (tampil di portofolio publik, maks. 1000 karakter)</span>
            <textarea name="bio" rows="3" maxlength="1000" value={v('bio')}></textarea>
          </label>
          <label class="field span-3"><span>Catatan internal (tidak dilihat model, tidak tampil di publik)</span>
            <textarea name="notes" rows="3" value={v('notes')}></textarea>
          </label>
        </div>
      </div>

      <div class="form-actions">
        <button class="btn" type="submit">Simpan</button>
        <a class="btn secondary" href={id ? `#/models/${id}` : '#/models'}>Batal</a>
      </div>
    </fieldset>
  </form>
{/if}
