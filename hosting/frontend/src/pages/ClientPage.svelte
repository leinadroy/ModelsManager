<script lang="ts">
  import { untrack } from 'svelte'
  import { api, errorText, formData } from '../lib/api.svelte'
  import { go } from '../lib/router.svelte'
  import type { BookingStatus, Client } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'
  import BookingList from '../components/BookingList.svelte'

  let { id }: { id?: number } = $props()

  type Row = { id: number; title: string; rate: number; status: BookingStatus; start_at: string; end_at: string; model_name: string }
  let client = $state<Partial<Client>>({})
  let bookings = $state<Row[]>([])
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
      .get<{ client: Client; bookings: Row[] }>(`clients/${id}`)
      .then((d) => {
        client = d.client
        bookings = d.bookings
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
      await api.post(id ? `clients/${id}/update` : 'clients', formData(e.currentTarget as HTMLFormElement))
      go('/clients')
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }

  async function remove() {
    if (!confirm(`Hapus klien ${client.company || client.name}?`)) return
    try {
      await api.post(`clients/${id}/delete`)
      go('/clients')
    } catch (e) {
      error = errorText(e)
    }
  }
</script>

<PageHeader title={id ? client.company || client.name || '' : 'Tambah klien'}>
  {#snippet actions()}
    {#if id}
      <a class="btn" href="#/bookings/new?client={id}">+ Booking</a>
      <button class="btn danger" onclick={remove}>Hapus</button>
    {/if}
  {/snippet}
</PageHeader>

{#if !loaded}
  {#if error}<div class="alert">{error}</div>{:else}<div class="loading">Memuat…</div>{/if}
{:else}
  <form onsubmit={submit}>
    {#if error}<div class="alert" role="alert">{error}</div>{/if}
    <fieldset disabled={busy}>
      <div class="card">
        <div class="grid cols-2">
          <label class="field"><span>Nama kontak</span><input name="name" required value={client.name ?? ''} /></label>
          <label class="field"><span>Perusahaan / brand</span><input name="company" value={client.company ?? ''} /></label>
          <label class="field"><span>Email</span><input name="email" type="email" value={client.email ?? ''} /></label>
          <label class="field"><span>Telepon</span><input name="phone" type="tel" value={client.phone ?? ''} /></label>
          <label class="field span-2"><span>Catatan</span><textarea name="notes" rows="3" value={client.notes ?? ''}></textarea></label>
        </div>
        <div class="form-actions">
          <button class="btn" type="submit">Simpan</button>
          <a class="btn secondary" href="#/clients">Batal</a>
        </div>
      </div>
    </fieldset>
  </form>

  {#if id}
    <h2 class="section-title">Booking</h2>
    <BookingList empty="Belum ada booking untuk klien ini." items={bookings.map((b) => ({ ...b, meta: b.model_name }))} />
  {/if}
{/if}
