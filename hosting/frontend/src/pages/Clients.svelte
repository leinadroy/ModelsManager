<script lang="ts">
  import { api, errorText } from '../lib/api.svelte'
  import { formatIDR } from '../lib/format'
  import type { Client } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  type Row = Client & { bookings: number; total: number }
  let clients = $state<Row[]>()
  let error = $state('')
  api.get<Row[]>('clients').then((c) => (clients = c)).catch((e) => (error = errorText(e)))
</script>

<PageHeader title="Klien" subtitle={clients ? `${clients.length} klien` : ''}>
  {#snippet actions()}<a class="btn" href="#/clients/new">+ Tambah klien</a>{/snippet}
</PageHeader>

{#if error}<div class="alert">{error}</div>
{:else if !clients}<div class="loading">Memuat…</div>
{:else if clients.length === 0}<div class="empty">Belum ada klien.</div>
{:else}
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Perusahaan</th><th>Kontak</th><th>Email / telepon</th><th class="right">Booking</th><th class="right">Nilai job</th></tr>
      </thead>
      <tbody>
        {#each clients as c (c.id)}
          <tr>
            <td><a class="link" style="font-weight: 500" href="#/clients/{c.id}">{c.company || '—'}</a></td>
            <td><a class="link" href="#/clients/{c.id}">{c.name}</a></td>
            <td class="muted">{[c.email, c.phone].filter(Boolean).join(' · ') || '—'}</td>
            <td class="right num">{c.bookings}</td>
            <td class="right num">{formatIDR(c.total)}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
