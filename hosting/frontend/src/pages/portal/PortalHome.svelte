<script lang="ts">
  // A signed-in model edits their own profile and portfolio photos.
  import { api, errorText, formData, portalPhotoUrl, portfolioUrl } from '../../lib/api.svelte'
  import { go } from '../../lib/router.svelte'
  import type { PortalData, PortalModel } from '../../lib/types'

  let { data = $bindable() }: { data: PortalData } = $props()

  const model = $derived(data.model as PortalModel)
  const photos = $derived(data.photos ?? [])
  const draft = $derived(data.draft ?? null)

  let error = $state('')
  let saved = $state(false)
  let busy = $state(false)
  let photoError = $state('')
  let uploading = $state(false)

  // The form shows the model's proposed values while a change is waiting (or was rejected), so they can keep editing it.
  const v = (k: keyof PortalModel) => ((draft && k in draft.data ? draft.data[k] : model?.[k]) ?? '') as string | number

  async function save(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    saved = false
    try {
      const res = await api.post<Pick<PortalData, 'model' | 'draft' | 'photos'>>('portal/profile', formData(e.currentTarget as HTMLFormElement))
      data = { ...data, ...res }
      saved = true
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
  }

  async function upload(e: SubmitEvent) {
    e.preventDefault()
    const form = e.currentTarget as HTMLFormElement
    uploading = true
    photoError = ''
    try {
      const res = await api.upload<Pick<PortalData, 'model' | 'photos'>>('portal/photos', new FormData(form))
      data = { ...data, ...res }
      form.reset()
    } catch (err) {
      photoError = errorText(err)
    } finally {
      uploading = false
    }
  }

  async function photoAction(id: number, action: 'cover' | 'delete') {
    if (action === 'delete' && !confirm('Hapus foto ini?')) return
    try {
      const res = await api.post<Pick<PortalData, 'model' | 'photos'>>(`portal/photos/${id}/${action}`)
      data = { ...data, ...res }
    } catch (err) {
      photoError = errorText(err)
    }
  }

  async function logout() {
    await api.post('portal/logout').catch(() => {})
    data = { ...data, account: null }
    go('/portal/login')
  }
</script>

<div class="portal">
  <header class="portal-bar">
    <div>
      <p class="brand-kicker">{data.agency} · Portal Model</p>
      <p style="font-weight: 600">{model.name}</p>
    </div>
    <div class="actions">
      <span class="small muted">{data.account?.email}</span>
      <button class="btn secondary" onclick={logout}>Keluar</button>
    </div>
  </header>

  <main class="container" style="padding: 24px 16px 48px">
    <div class="card" style="margin-bottom: 16px">
      {#if model.is_public && model.slug}
        <p><span class="badge st-confirmed">Tayang</span> Portofoliomu bisa dilihat publik:</p>
        <p style="margin-top: 8px"><a class="link" style="font-weight: 500; word-break: break-all" href={portfolioUrl(model.slug)} target="_blank" rel="noopener">{portfolioUrl(model.slug)}</a></p>
        <p class="small muted" style="margin-top: 8px">Perubahan profil dan foto baru tampil di sana setelah disetujui agensi. Nomor HP, email, dan tanggal lahirmu tidak ditampilkan.</p>
      {:else}
        <p><span class="badge st-cancelled" style="text-decoration: none">Belum tayang</span> Portofoliomu belum dipublikasikan.</p>
        <p class="small muted" style="margin-top: 8px">Lengkapi data dan foto. Agensi akan mempublikasikannya setelah dicek.</p>
      {/if}
    </div>

    {#if saved}
      <div class="notice ok">
        {draft?.status === 'pending' ? 'Tersimpan. Perubahan profil publik sudah dikirim ke agensi dan tampil setelah disetujui.' : 'Data tersimpan.'}
      </div>
    {/if}
    {#if draft?.status === 'pending'}
      <div class="notice">Perubahan profil ({Object.keys(draft.data).length} isian) sedang menunggu persetujuan agensi. Kamu masih bisa mengubahnya sebelum disetujui.</div>
    {:else if draft?.status === 'rejected'}
      <div class="notice bad">
        Perubahan profilmu ditolak agensi{draft.review_note ? `: “${draft.review_note}”` : '.'} Perbaiki isian di bawah lalu simpan lagi untuk mengirim ulang.
      </div>
    {/if}
    {#if error}<div class="alert" role="alert">{error}</div>{/if}

    <div class="card">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 16px">
        <h2 style="margin: 0">Foto portofolio ({photos.length})</h2>
        <form onsubmit={upload} style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center">
          <input type="file" name="photos[]" accept="image/jpeg,image/png,image/webp" multiple required style="max-width: 240px" disabled={uploading} />
          <button class="btn secondary" type="submit" disabled={uploading}>{uploading ? 'Mengupload…' : 'Upload'}</button>
        </form>
      </div>
      {#if photoError}<div class="alert" role="alert">{photoError}</div>{/if}
      {#if photos.length === 0}
        <div class="empty">Belum ada foto. Upload JPG, PNG, atau WebP (maks. 8 MB per foto). Foto baru tampil di portofolio setelah disetujui agensi.</div>
      {:else}
        <div class="photo-grid">
          {#each photos as p (p.id)}
            <div class="photo-tile {p.approval}">
              <img src={portalPhotoUrl(p.id)} alt="" loading="lazy" />
              {#if p.is_cover}<span class="tag">Foto utama</span>{/if}
              {#if p.approval === 'pending'}<span class="state pending">Menunggu persetujuan</span>
              {:else if p.approval === 'rejected'}<span class="state rejected">Ditolak</span>
                {#if p.review_note}<span class="reason">{p.review_note}</span>{/if}
              {/if}
              <div class="tools">
                {#if !p.is_cover}<button onclick={() => photoAction(p.id, 'cover')}>Jadikan utama</button>{/if}
                <button class="del" onclick={() => photoAction(p.id, 'delete')}>Hapus</button>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>

    <form onsubmit={save} style="margin-top: 16px">
      <fieldset disabled={busy}>
        <div class="card">
          <h2>Profil publik</h2>
          <p class="small muted" style="margin: -8px 0 16px">Profil publik dan ukuran tampil di portofolio setelah disetujui agensi.</p>
          <div class="grid cols-2">
            <label class="field span-2"><span>Nama</span><input name="name" required value={v('name')} /></label>
            <label class="field span-2"><span>Bio singkat (tampil di portofolio, maks. 1000 karakter)</span>
              <textarea name="bio" rows="4" maxlength="1000" value={v('bio')} placeholder="Pengalaman, keahlian, gaya yang kamu kuasai…"></textarea>
            </label>
            <label class="field"><span>Instagram</span><input name="instagram" placeholder="@username" value={v('instagram')} /></label>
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
          <h2>Data pribadi</h2>
          <p class="small muted" style="margin: -8px 0 16px">Hanya dilihat agensi, tidak pernah ditampilkan di portofolio publik. Langsung tersimpan tanpa persetujuan.</p>
          <div class="grid cols-2">
            <label class="field"><span>Gender</span>
              <select name="gender" value={v('gender')}>
                <option value="">—</option><option value="female">Perempuan</option><option value="male">Laki-laki</option><option value="other">Lainnya</option>
              </select>
            </label>
            <label class="field"><span>Tanggal lahir</span><input name="birth_date" type="date" value={v('birth_date')} /></label>
            <label class="field"><span>Telepon / WhatsApp</span><input name="phone" type="tel" value={v('phone')} /></label>
            <label class="field"><span>Email kontak</span><input name="email" type="email" value={v('email')} /></label>
          </div>
        </div>

        <div class="form-actions">
          <button class="btn" type="submit">Simpan data</button>
        </div>
      </fieldset>
    </form>
  </main>
</div>
