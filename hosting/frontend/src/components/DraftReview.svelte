<script lang="ts">
  // Staff review of a model's proposed public-profile changes: current vs proposed, approve or reject.
  import { api, errorText } from '../lib/api.svelte'
  import { PUBLIC_FIELD_LABELS, type Model, type ProfileDraft } from '../lib/types'

  let { model, draft, onchange }: { model: Model; draft: ProfileDraft; onchange: () => void } = $props()

  let busy = $state(false)
  let error = $state('')
  let rejecting = $state(false)
  let note = $state('')

  const rows = $derived(Object.entries(draft.data).map(([k, v]) => ({
    label: PUBLIC_FIELD_LABELS[k] ?? k,
    old: (model as Record<string, unknown>)[k] ?? '',
    next: v ?? '',
  })))

  async function act(action: 'approve' | 'reject') {
    busy = true
    error = ''
    try {
      await api.post(`models/${model.id}/draft/${action}`, action === 'reject' ? { note } : {})
      onchange()
    } catch (e) {
      error = errorText(e)
    } finally {
      busy = false
    }
  }
</script>

<div class="card" style="margin-bottom: 16px; border-color: #fde68a">
  {#if draft.status === 'pending'}
    <h2>Perubahan profil menunggu persetujuan</h2>
    <p class="small muted" style="margin: -8px 0 12px">Dikirim model lewat portal {draft.submitted_at.slice(0, 16)}. Halaman publik masih memakai data lama sampai disetujui.</p>
  {:else}
    <h2>Perubahan profil ditolak</h2>
    <p class="small muted" style="margin: -8px 0 12px">Model sudah melihat alasannya di portal{draft.review_note ? `: “${draft.review_note}”` : '.'}</p>
  {/if}
  {#if error}<div class="alert" role="alert">{error}</div>{/if}
  <table class="diff">
    <tbody>
      {#each rows as r (r.label)}
        <tr><th>{r.label}</th><td class="old">{r.old || '—'}</td><td class="new">{r.next || '(kosong)'}</td></tr>
      {/each}
    </tbody>
  </table>
  {#if draft.status === 'pending'}
    {#if rejecting}
      <label class="field" style="margin-top: 12px"><span>Alasan penolakan (dilihat model)</span>
        <textarea rows="2" maxlength="500" bind:value={note} placeholder="Contoh: tinggi badan tidak sesuai hasil ukur di agensi."></textarea>
      </label>
      <div class="form-actions" style="justify-content: flex-start">
        <button class="btn danger" disabled={busy} onclick={() => act('reject')}>Tolak perubahan</button>
        <button class="btn secondary" disabled={busy} onclick={() => (rejecting = false)}>Batal</button>
      </div>
    {:else}
      <div class="form-actions" style="justify-content: flex-start">
        <button class="btn" disabled={busy} onclick={() => act('approve')}>Setujui &amp; tayangkan</button>
        <button class="btn secondary" disabled={busy} onclick={() => (rejecting = true)}>Tolak…</button>
      </div>
    {/if}
  {/if}
</div>
