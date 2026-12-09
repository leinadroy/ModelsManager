<script lang="ts">
  import { api, errorText, photoUrl } from '../lib/api.svelte'
  import { ageFrom } from '../lib/format'
  import { go, href, router } from '../lib/router.svelte'
  import { MODEL_CATEGORIES, type ModelCard } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  const q = router.query.get('q') ?? ''
  const category = router.query.get('category') ?? ''
  const status = router.query.get('status') ?? 'active'

  let models = $state<ModelCard[]>()
  let error = $state('')
  api.get<ModelCard[]>('models', { q, category, status }).then((m) => (models = m)).catch((e) => (error = errorText(e)))

  function filter(e: SubmitEvent) {
    e.preventDefault()
    const f = new FormData(e.currentTarget as HTMLFormElement)
    go(href('/models', { q: String(f.get('q') ?? ''), category: String(f.get('category') ?? ''), status: String(f.get('status') ?? '') }).slice(1))
  }

  const info = (m: ModelCard) => {
    const age = ageFrom(m.birth_date)
    return [m.category, m.height_cm && `${m.height_cm} cm`, age !== null && `${age} th`].filter(Boolean).join(' · ') || '—'
  }
</script>

<PageHeader title="Model" subtitle={models ? `${models.length} model` : ''}>
  {#snippet actions()}<a class="btn" href="#/models/new">+ Tambah model</a>{/snippet}
</PageHeader>

<form class="filters" onsubmit={filter}>
  <input name="q" value={q} placeholder="Cari nama atau Instagram…" />
  <select name="category" value={category}>
    <option value="">Semua kategori</option>
    {#each MODEL_CATEGORIES as c (c)}<option>{c}</option>{/each}
  </select>
  <select name="status" value={status}>
    <option value="active">Aktif</option>
    <option value="inactive">Nonaktif</option>
    <option value="all">Semua status</option>
  </select>
  <button class="btn secondary" type="submit">Filter</button>
</form>

{#if error}<div class="alert">{error}</div>
{:else if !models}<div class="loading">Memuat…</div>
{:else if models.length === 0}<div class="empty">Tidak ada model yang cocok.</div>
{:else}
  <div class="model-grid">
    {#each models as m (m.id)}
      <a class="model-card" href="#/models/{m.id}">
        <div class="photo">
          {#if m.cover_id}<img src={photoUrl(m.cover_id)} alt={m.name} loading="lazy" />{:else}{m.name.slice(0, 1)}{/if}
        </div>
        <div class="info">
          <p class="truncate" style="font-weight: 500">
            {m.name}{#if m.status === 'inactive'}<span class="small muted"> · nonaktif</span>{/if}{#if m.is_public}<span class="small" style="color: #065f46"> · publik</span>{/if}
          </p>
          <p class="truncate small muted">{info(m)}</p>
        </div>
      </a>
    {/each}
  </div>
{/if}
