<script lang="ts">
  import { api, errorText } from '../lib/api.svelte'
  import { pad, ymd } from '../lib/format'
  import { go, href, router } from '../lib/router.svelte'
  import type { Booking } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  const now = new Date()
  const m = /^\d{4}-\d{2}$/.test(router.query.get('m') ?? '') ? router.query.get('m')! : `${now.getFullYear()}-${pad(now.getMonth() + 1)}`
  const model = router.query.get('model') ?? ''
  const [year, month] = m.split('-').map(Number)

  // Monday-first grid covering the whole month.
  const first = new Date(year, month - 1, 1)
  const gridStart = new Date(year, month - 1, 1 - ((first.getDay() + 6) % 7))
  const last = new Date(year, month, 0)
  const gridEnd = new Date(year, month - 1, last.getDate() + 1 + ((7 - ((last.getDay() + 6) % 7) - 1) % 7))
  const days: Date[] = []
  for (let d = new Date(gridStart); d < gridEnd; d.setDate(d.getDate() + 1)) days.push(new Date(d))

  let data = $state<{ today: string; bookings: Booking[]; models: { id: number; name: string }[] }>()
  let error = $state('')
  api
    .get<typeof data>('calendar', { m, model, from: ymd(gridStart), to: ymd(gridEnd) })
    .then((d) => (data = d))
    .catch((e) => (error = errorText(e)))

  // Each booking appears on every day it spans.
  const byDay = $derived.by(() => {
    const map = new Map<string, Booking[]>()
    for (const b of data?.bookings ?? []) {
      const s = b.start_at.slice(0, 10)
      const e = b.end_at.slice(0, 10)
      for (const d of days) {
        const k = ymd(d)
        if (k >= s && k <= e) map.set(k, [...(map.get(k) ?? []), b])
      }
    }
    return map
  })

  const shift = (n: number) => {
    const d = new Date(year, month - 1 + n, 1)
    return href('/calendar', { m: `${d.getFullYear()}-${pad(d.getMonth() + 1)}`, model })
  }

  function filter(e: Event) {
    go(href('/calendar', { m, model: (e.currentTarget as HTMLSelectElement).value }).slice(1))
  }
</script>

<PageHeader title={first.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })} subtitle={data ? `${data.bookings.length} booking` : ''}>
  {#snippet actions()}
    <a class="btn secondary" href={shift(-1)} aria-label="Bulan sebelumnya">←</a>
    <a class="btn secondary" href={href('/calendar', { model })}>Hari ini</a>
    <a class="btn secondary" href={shift(1)} aria-label="Bulan berikutnya">→</a>
  {/snippet}
</PageHeader>

<div class="filters">
  <select value={model} onchange={filter} aria-label="Filter model">
    <option value="">Semua model</option>
    {#each data?.models ?? [] as mo (mo.id)}<option value={String(mo.id)}>{mo.name}</option>{/each}
  </select>
</div>

{#if error}<div class="alert">{error}</div>{/if}

<div class="cal-wrap">
  <div class="cal">
    {#each ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'] as d (d)}<div class="dow">{d}</div>{/each}
    {#each days as d (ymd(d))}
      {@const key = ymd(d)}
      <div class="day" class:out={d.getMonth() !== month - 1}>
        <div class="day-head">
          <span class="date" class:today={key === data?.today}>{d.getDate()}</span>
          <a class="add" href={href('/bookings/new', { date: key, model })} aria-label="Booking baru {key}">+</a>
        </div>
        {#each byDay.get(key) ?? [] as b (b.id)}
          <a class="event ev-{b.status}" href="#/bookings/{b.id}" title="{b.title} · {b.model_name} · {b.client_company || b.client_name}">
            {#if b.start_at.slice(0, 10) === key}<span class="num">{b.start_at.slice(11)}</span>&nbsp;{/if}<strong>{b.model_name}</strong> · {b.title}
          </a>
        {/each}
      </div>
    {/each}
  </div>
</div>
