<script lang="ts">
  import { api, errorText, photoUrl } from '../lib/api.svelte'
  import { ageFrom, formatDate, formatIDR } from '../lib/format'
  import { go } from '../lib/router.svelte'
  import type { BookingStatus, Model, Photo, ProfileDraft } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'
  import BookingList from '../components/BookingList.svelte'
  import PortfolioPanel from '../components/PortfolioPanel.svelte'
  import DraftReview from '../components/DraftReview.svelte'

  let { id }: { id: number } = $props()

  type Row = { id: number; title: string; rate: number; status: BookingStatus; start_at: string; end_at: string; client_name: string; client_company: string | null }
  type Data = {
    model: Model
    photos: Photo[]
    draft: ProfileDraft | null
    bookings: Row[]
    earned: number
    account: { email: string; last_login_at: string | null; created_at: string } | null
    pendingInvite: { expires_at: string } | null
  }

  let data = $state<Data>()
  let error = $state('')
  let uploadError = $state('')
  let busy = $state(false)

  function load() {
    return api.get<Data>(`models/${id}`).then((d) => (data = d)).catch((e) => (error = errorText(e)))
  }
  load()

  async function remove() {
    if (!data || !confirm(`Hapus ${data.model.name}? Semua fotonya juga terhapus.`)) return
    try {
      await api.post(`models/${id}/delete`)
      go('/models')
    } catch (e) {
      error = errorText(e)
    }
  }

  async function upload(e: SubmitEvent) {
    e.preventDefault()
    const form = e.currentTarget as HTMLFormElement
    busy = true
    uploadError = ''
    try {
      await api.upload(`models/${id}/photos`, new FormData(form))
      form.reset()
      await load()
    } catch (err) {
      uploadError = errorText(err)
    } finally {
      busy = false
    }
  }

  async function photoAction(photoId: number, action: 'cover' | 'delete' | 'approve' | 'reject') {
    if (action === 'delete' && !confirm('Hapus foto ini?')) return
    let body = {}
    if (action === 'reject') {
      const note = prompt('Alasan foto ditolak (dilihat model, boleh kosong):')
      if (note === null) return
      body = { note }
    }
    try {
      await api.post(`photos/${photoId}/${action}`, body)
      await load()
    } catch (e) {
      uploadError = errorText(e)
    }
  }

  const facts = $derived.by(() => {
    if (!data) return []
    const m = data.model
    const age = ageFrom(m.birth_date)
    const sizes = [m.bust_cm, m.waist_cm, m.hips_cm]
    return [
      ['Kategori', m.category],
      ['Gender', m.gender === 'female' ? 'Perempuan' : m.gender === 'male' ? 'Laki-laki' : m.gender],
      ['Usia', age !== null && m.birth_date ? `${age} tahun (${formatDate(m.birth_date)})` : null],
      ['Tinggi', m.height_cm ? `${m.height_cm} cm` : null],
      ['Ukuran (D-P-P)', sizes.some(Boolean) ? sizes.map((s) => s ?? '–').join(' / ') : null],
      ['Sepatu', m.shoe_size],
      ['Rambut', m.hair_color],
      ['Mata', m.eye_color],
      ['Telepon', m.phone],
      ['Email', m.email],
      ['Instagram', m.instagram],
    ] as [string, string | null][]
  })
</script>

{#if error && !data}<div class="alert">{error}</div>
{:else if !data}<div class="loading">Memuat…</div>
{:else}
  <PageHeader title={data.model.name} subtitle={data.model.status === 'inactive' ? 'Nonaktif' : 'Aktif'}>
    {#snippet actions()}
      <a class="btn" href="#/bookings/new?model={id}">+ Booking</a>
      <a class="btn secondary" href="#/models/{id}/edit">Edit</a>
      <button class="btn danger" onclick={remove}>Hapus</button>
    {/snippet}
  </PageHeader>
  {#if error}<div class="alert" role="alert">{error}</div>{/if}
  {#if data.draft}<DraftReview model={data.model} draft={data.draft} onchange={load} />{/if}

  <div class="detail-grid">
    <div class="card">
      <h2>Profil</h2>
      <dl class="facts">
        {#each facts as [k, val] (k)}<div><dt>{k}</dt><dd>{val || '—'}</dd></div>{/each}
      </dl>
      {#if data.model.notes}<p class="divider" style="white-space: pre-wrap; color: var(--soft)">{data.model.notes}</p>{/if}
      <p class="divider"><span class="muted">Total job (confirmed + selesai): </span><strong>{formatIDR(data.earned)}</strong></p>
    </div>

    <div class="card">
      <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 16px">
        <h2 style="margin: 0">Portofolio ({data.photos.length})</h2>
        <form onsubmit={upload} style="display: flex; flex-wrap: wrap; gap: 8px; align-items: center">
          <input type="file" name="photos[]" accept="image/jpeg,image/png,image/webp" multiple required style="max-width: 240px" disabled={busy} />
          <button class="btn secondary" type="submit" disabled={busy}>{busy ? 'Mengupload…' : 'Upload'}</button>
        </form>
      </div>
      {#if uploadError}<div class="alert" role="alert">{uploadError}</div>{/if}
      {#if data.photos.length === 0}
        <div class="empty">Belum ada foto. Upload JPG, PNG, atau WebP (maks. 8 MB per foto).</div>
      {:else}
        <div class="photo-grid">
          {#each data.photos as p (p.id)}
            <div class="photo-tile {p.approval}">
              <img src={photoUrl(p.id)} alt="" loading="lazy" />
              {#if p.is_cover}<span class="tag">Cover</span>{/if}
              {#if p.approval === 'pending'}<span class="state pending">Menunggu</span>
              {:else if p.approval === 'rejected'}<span class="state rejected">Ditolak</span>
                {#if p.review_note}<span class="reason">{p.review_note}</span>{/if}
              {/if}
              <div class="tools">
                {#if p.approval !== 'approved'}<button class="ok" onclick={() => photoAction(p.id, 'approve')}>Setujui</button>{/if}
                {#if p.approval === 'pending'}<button class="del" onclick={() => photoAction(p.id, 'reject')}>Tolak</button>{/if}
                {#if !p.is_cover}<button onclick={() => photoAction(p.id, 'cover')}>Jadikan cover</button>{/if}
                <button class="del" onclick={() => photoAction(p.id, 'delete')}>Hapus</button>
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </div>

  <PortfolioPanel model={data.model} photoCount={data.photos.filter((p) => p.approval === 'approved').length} account={data.account} pendingInvite={data.pendingInvite} onchange={load} />

  <h2 class="section-title">Riwayat booking</h2>
  <BookingList empty="Belum ada booking." items={data.bookings.map((b) => ({ ...b, meta: b.client_company || b.client_name }))} />
{/if}
