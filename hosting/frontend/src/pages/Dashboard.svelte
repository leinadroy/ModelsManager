<script lang="ts">
  import { api, errorText } from '../lib/api.svelte'
  import { formatIDR } from '../lib/format'
  import type { Booking } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'
  import BookingList from '../components/BookingList.svelte'

  type Data = {
    today: string
    activeModels: number
    clients: number
    monthBookings: number
    monthRevenue: number
    pendingOptions: number
    pendingApprovals: number
    upcoming: Booking[]
  }

  let data = $state<Data>()
  let error = $state('')
  api.get<Data>('dashboard').then((d) => (data = d)).catch((e) => (error = errorText(e)))

  const todayLabel = $derived.by(() => {
    if (!data) return ''
    const [y, m, d] = data.today.split('-').map(Number)
    return new Date(y, m - 1, d).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  })
</script>

<PageHeader title="Dashboard" subtitle={todayLabel}>
  {#snippet actions()}<a class="btn" href="#/bookings/new">+ Booking baru</a>{/snippet}
</PageHeader>

{#if error}<div class="alert">{error}</div>
{:else if !data}<div class="loading">Memuat…</div>
{:else}
  {#if data.pendingApprovals > 0}
    <a class="notice approval-notice" href="#/approvals">
      <strong>{data.pendingApprovals} model</strong> menunggu persetujuan perubahan profil atau foto. <span class="link">Tinjau →</span>
    </a>
  {/if}
  <div class="grid cols-4">
    <a class="card" href="#/models"><p class="stat-label">Model aktif</p><p class="stat-value">{data.activeModels}</p></a>
    <a class="card" href="#/clients"><p class="stat-label">Klien</p><p class="stat-value">{data.clients}</p></a>
    <a class="card" href="#/calendar"><p class="stat-label">Booking bulan ini</p><p class="stat-value">{data.monthBookings}</p></a>
    <a class="card" href="#/bookings?status=option"><p class="stat-label">Option menunggu konfirmasi</p><p class="stat-value">{data.pendingOptions}</p></a>
  </div>
  <div class="card" style="margin-top: 16px">
    <p class="stat-label">Pendapatan bulan ini (confirmed + selesai)</p>
    <p class="stat-value">{formatIDR(data.monthRevenue)}</p>
  </div>

  <h2 class="section-title">7 hari ke depan</h2>
  <BookingList
    showRate={false}
    empty="Belum ada booking dalam 7 hari ke depan."
    items={data.upcoming.map((b) => ({ ...b, meta: [b.model_name, b.client_company || b.client_name, b.location].filter(Boolean).join(' · ') }))}
  />
{/if}
