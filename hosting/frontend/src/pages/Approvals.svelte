<script lang="ts">
  // Models whose portal changes (profile or photos) wait for agency review.
  import { api, errorText, photoUrl } from '../lib/api.svelte'
  import type { PendingApproval } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  let items = $state<PendingApproval[]>()
  let error = $state('')
  api.get<PendingApproval[]>('approvals').then((d) => (items = d)).catch((e) => (error = errorText(e)))
</script>

<PageHeader title="Persetujuan" subtitle="Perubahan dari portal model yang belum tampil di publik" />

{#if error}<div class="alert">{error}</div>
{:else if !items}<div class="loading">Memuat…</div>
{:else if items.length === 0}
  <div class="empty">Tidak ada yang menunggu persetujuan.</div>
{:else}
  <div class="list">
    {#each items as m (m.id)}
      <a class="list-row" href="#/models/{m.id}">
        {#if m.cover_id}<img src={photoUrl(m.cover_id)} alt="" style="width: 40px; height: 52px; object-fit: cover; border-radius: 6px" />{/if}
        <div class="grow">
          <p class="title">{m.name}</p>
          <p class="meta">
            {[m.submitted_at ? 'Perubahan profil' : null, m.pending_photos ? `${m.pending_photos} foto baru` : null].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span class="link small">Tinjau →</span>
      </a>
    {/each}
  </div>
{/if}
