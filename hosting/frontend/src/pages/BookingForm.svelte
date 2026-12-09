<script lang="ts">
  import { api, errorText, formData } from '../lib/api.svelte'
  import { go, router } from '../lib/router.svelte'
  import { BOOKING_STATUSES, type Booking } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'
  import StatusBadge from '../components/StatusBadge.svelte'

  let { id }: { id?: number } = $props()

  type Options = { models: { id: number; name: string }[]; clients: { id: number; name: string; company: string | null }[] }

  const date = /^\d{4}-\d{2}-\d{2}$/.test(router.query.get('date') ?? '') ? router.query.get('date') : null
  let booking = $state<Partial<Booking>>({
    status: 'option',
    model_id: Number(router.query.get('model')) || undefined,
    client_id: Number(router.query.get('client')) || undefined,
    start_at: date ? `${date}T09:00` : '',
    end_at: date ? `${date}T17:00` : '',
  })
  let options = $state<Options>()
  let error = $state('')
  let busy = $state(false)

  async function load() {
    try {
      if (id) booking = await api.get<Booking>(`bookings/${id}`)
      options = await api.get<Options>('bookings/options', { model: booking.model_id })
    } catch (e) {
      error = errorText(e)
    }
  }
  load()

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      const res = await api.post<{ id: number }>(id ? `bookings/${id}/update` : 'bookings', formData(e.currentTarget as HTMLFormElement))
      go(id ? '/bookings' : `/bookings/${res.id}`)
    } catch (err) {
      error = errorText(err)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      busy = false
    }
  }

  async function remove() {
    if (!confirm('Hapus booking ini?')) return
    try {
      await api.post(`bookings/${id}/delete`)
      go('/bookings')
    } catch (e) {
      error = errorText(e)
    }
  }
</script>

<PageHeader title={id ? booking.title ?? '' : 'Booking baru'}>
  {#snippet actions()}
    {#if id && booking.status}
      <StatusBadge status={booking.status} />
      <button class="btn danger" onclick={remove}>Hapus</button>
    {/if}
  {/snippet}
</PageHeader>

{#if !options}
  {#if error}<div class="alert">{error}</div>{:else}<div class="loading">Memuat…</div>{/if}
{:else}
  <form onsubmit={submit}>
    {#if error}<div class="alert" role="alert">{error}</div>{/if}
    <fieldset disabled={busy}>
      <div class="card">
        {#if options.clients.length === 0}
          <div class="notice">Belum ada klien. <a class="link" href="#/clients/new">Tambah klien dulu</a>.</div>
        {/if}
        <div class="grid cols-2">
          <label class="field"><span>Model</span>
            <select name="model_id" required value={booking.model_id ?? ''}>
              <option value="">Pilih model…</option>
              {#each options.models as m (m.id)}<option value={m.id}>{m.name}</option>{/each}
            </select>
          </label>
          <label class="field"><span>Klien</span>
            <select name="client_id" required value={booking.client_id ?? ''}>
              <option value="">Pilih klien…</option>
              {#each options.clients as c (c.id)}<option value={c.id}>{c.company ? `${c.company} (${c.name})` : c.name}</option>{/each}
            </select>
          </label>
          <label class="field span-2"><span>Judul job</span><input name="title" required placeholder="mis. Photoshoot katalog" value={booking.title ?? ''} /></label>
          <label class="field"><span>Mulai</span><input name="start_at" type="datetime-local" required value={booking.start_at ?? ''} /></label>
          <label class="field"><span>Selesai</span><input name="end_at" type="datetime-local" required value={booking.end_at ?? ''} /></label>
          <label class="field"><span>Lokasi</span><input name="location" value={booking.location ?? ''} /></label>
          <label class="field"><span>Fee (Rp)</span><input name="rate" type="number" min="0" step="1000" value={booking.rate ?? ''} /></label>
          <label class="field"><span>Status</span>
            <select name="status" value={booking.status}>
              {#each BOOKING_STATUSES as s (s.value)}<option value={s.value}>{s.label}</option>{/each}
            </select>
          </label>
          <label class="check"><input type="checkbox" name="allow_overlap" /> Izinkan bentrok jadwal</label>
          <label class="field span-2"><span>Catatan</span><textarea name="notes" rows="3" value={booking.notes ?? ''}></textarea></label>
        </div>
        <div class="form-actions">
          <button class="btn" type="submit">Simpan</button>
          <a class="btn secondary" href="#/bookings">Batal</a>
        </div>
      </div>
    </fieldset>
  </form>
{/if}
