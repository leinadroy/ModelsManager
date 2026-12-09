<script lang="ts">
  import { formatIDR, formatRange } from '../lib/format'
  import type { BookingStatus } from '../lib/types'
  import StatusBadge from './StatusBadge.svelte'

  type Item = { id: number; title: string; start_at: string; end_at: string; status: BookingStatus; rate?: number; meta: string }
  let { items, empty, showRate = true }: { items: Item[]; empty: string; showRate?: boolean } = $props()
</script>

{#if items.length === 0}
  <div class="empty">{empty}</div>
{:else}
  <div class="list">
    {#each items as b (b.id)}
      <a class="list-row" href="#/bookings/{b.id}">
        <div class="grow">
          <p class="title">{b.title}</p>
          <p class="meta">{b.meta}</p>
        </div>
        <p class="small num muted">{formatRange(b.start_at, b.end_at)}</p>
        {#if showRate && b.rate !== undefined}<p class="small num right" style="width: 8rem">{formatIDR(b.rate)}</p>{/if}
        <StatusBadge status={b.status} />
      </a>
    {/each}
  </div>
{/if}
