<script lang="ts">
  import { api, errorText } from '../lib/api.svelte'
  import { formatIDR, formatRange } from '../lib/format'
  import { href, router } from '../lib/router.svelte'
  import { BOOKING_STATUSES, type Booking } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'
  import StatusBadge from '../components/StatusBadge.svelte'

  const status = router.query.get('status') ?? ''
  const when = router.query.get('when') ?? 'upcoming'

  let bookings = $state<Booking[]>()
  let error = $state('')
  api.get<Booking[]>('bookings', { status, when }).then((b) => (bookings = b)).catch((e) => (error = errorText(e)))

  const total = $derived((bookings ?? []).filter((b) => b.status !== 'cancelled').reduce((s, b) => s + Number(b.rate), 0))
  const tabs = [
    ['Akan datang', 'upcoming'],
    ['Lewat', 'past'],
    ['Semua', 'all'],
  ]
</script>

<PageHeader title="Booking" subtitle={bookings ? `${bookings.length} booking · ${formatIDR(total)}` : ''}>
  {#snippet actions()}<a class="btn" href="#/bookings/new">+ Booking baru</a>{/snippet}
</PageHeader>

<div class="tabs">
  {#each tabs as [label, value] (value)}
    <a href={href('/bookings', { when: value, status })} class:active={when === value}>{label}</a>
  {/each}
</div>
<div class="pills">
  <a href={href('/bookings', { when })} class:active={status === ''}>Semua status</a>
  {#each BOOKING_STATUSES as s (s.value)}
    <a href={href('/bookings', { when, status: s.value })} class:active={status === s.value}>{s.label}</a>
  {/each}
</div>

{#if error}<div class="alert">{error}</div>
{:else if !bookings}<div class="loading">Memuat…</div>
{:else if bookings.length === 0}<div class="empty">Tidak ada booking.</div>
{:else}
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Waktu</th><th>Job</th><th>Model</th><th>Klien</th><th class="right">Fee</th><th>Status</th></tr>
      </thead>
      <tbody>
        {#each bookings as b (b.id)}
          <tr>
            <td class="nowrap num muted">{formatRange(b.start_at, b.end_at)}</td>
            <td>
              <a class="link" style="font-weight: 500" href="#/bookings/{b.id}">{b.title}</a>
              {#if b.location}<span class="small muted" style="display: block">{b.location}</span>{/if}
            </td>
            <td><a class="link" href="#/models/{b.model_id}">{b.model_name}</a></td>
            <td>{b.client_company || b.client_name}</td>
            <td class="right num">{formatIDR(b.rate)}</td>
            <td><StatusBadge status={b.status} /></td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
