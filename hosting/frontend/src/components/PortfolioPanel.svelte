<script lang="ts">
  // Staff controls for a model's public portfolio and portal access.
  import { api, errorText, inviteUrl, portfolioUrl } from '../lib/api.svelte'
  import { formatDate } from '../lib/format'
  import type { Model } from '../lib/types'

  type Account = { email: string; last_login_at: string | null; created_at: string } | null
  let {
    model,
    photoCount,
    account,
    pendingInvite,
    onchange,
  }: { model: Model; photoCount: number; account: Account; pendingInvite: { expires_at: string } | null; onchange: () => void } = $props()

  let error = $state('')
  let busy = $state(false)
  let invite = $state<{ url: string; expires: string }>()
  let copied = $state('')

  async function publish(isPublic: boolean, slug?: string) {
    busy = true
    error = ''
    try {
      await api.post(`models/${model.id}/publish`, { is_public: isPublic, slug: slug ?? model.slug ?? '' })
      onchange()
    } catch (e) {
      error = errorText(e)
    } finally {
      busy = false
    }
  }

  function saveSlug(e: SubmitEvent) {
    e.preventDefault()
    const slug = String(new FormData(e.currentTarget as HTMLFormElement).get('slug') ?? '')
    publish(!!model.is_public, slug)
  }

  async function makeInvite() {
    if (account && !confirm(`${model.name} sudah punya akun portal. Link baru ini bisa dipakai untuk mengatur ulang email dan password-nya. Lanjut?`)) return
    busy = true
    error = ''
    try {
      const res = await api.post<{ token: string; expires_at: string }>(`models/${model.id}/invite`)
      invite = { url: inviteUrl(res.token), expires: res.expires_at }
    } catch (e) {
      error = errorText(e)
    } finally {
      busy = false
    }
  }

  async function revoke() {
    if (!confirm(`Cabut akses portal ${model.name}? Dia tidak bisa login lagi. Data dan fotonya tetap ada.`)) return
    try {
      await api.post(`models/${model.id}/revoke-access`)
      invite = undefined
      onchange()
    } catch (e) {
      error = errorText(e)
    }
  }

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text)
      copied = what
      setTimeout(() => (copied = ''), 2000)
    } catch {
      copied = ''
    }
  }
</script>

<div class="card" style="margin-top: 16px">
  <h2>Portofolio online & portal model</h2>
  {#if error}<div class="alert" role="alert">{error}</div>{/if}

  <div class="grid cols-2">
    <div>
      <p style="font-weight: 500">Portofolio publik</p>
      {#if model.is_public && model.slug}
        <p style="margin-top: 6px"><span class="badge st-confirmed">Tayang</span></p>
        <div class="link-box">
          <input readonly value={portfolioUrl(model.slug)} aria-label="Link portofolio" />
          <button class="btn secondary" onclick={() => copy(portfolioUrl(model.slug!), 'portfolio')}>{copied === 'portfolio' ? 'Tersalin' : 'Salin'}</button>
          <a class="btn secondary" href={portfolioUrl(model.slug)} target="_blank" rel="noopener">Buka</a>
        </div>
        <button class="btn danger" style="margin-top: 12px" disabled={busy} onclick={() => publish(false)}>Sembunyikan dari publik</button>
      {:else}
        <p class="small muted" style="margin-top: 6px">
          Belum tayang. Yang tampil di publik: nama, kategori, ukuran, bio, Instagram, dan foto. Telepon, email, tanggal lahir, dan catatan internal tidak pernah ditampilkan.
        </p>
        <button class="btn" style="margin-top: 12px" disabled={busy || photoCount === 0} onclick={() => publish(true)}>Publikasikan</button>
        {#if photoCount === 0}<p class="small muted" style="margin-top: 6px">Perlu minimal satu foto yang sudah disetujui.</p>{/if}
      {/if}
      {#if model.slug}
        <form onsubmit={saveSlug} style="margin-top: 16px">
          <label class="field"><span>Alamat portofolio</span>
            <div class="link-box" style="margin-top: 0">
              <input name="slug" value={model.slug} pattern="[a-z0-9]+(-[a-z0-9]+)*" maxlength="100" required />
              <button class="btn secondary" type="submit" disabled={busy}>Ubah</button>
            </div>
          </label>
        </form>
      {/if}
    </div>

    <div>
      <p style="font-weight: 500">Akun portal model</p>
      {#if account}
        <p class="small" style="margin-top: 6px">
          Login sebagai <strong>{account.email}</strong>.
          {account.last_login_at ? `Terakhir masuk ${formatDate(account.last_login_at)}.` : 'Belum pernah masuk.'}
        </p>
      {:else}
        <p class="small muted" style="margin-top: 6px">
          Belum ada akun. Buat link undangan, lalu kirim ke model. Model bisa mengisi data diri dan upload foto sendiri.
        </p>
      {/if}
      {#if pendingInvite && !invite}<p class="small muted" style="margin-top: 6px">Ada link undangan aktif sampai {formatDate(pendingInvite.expires_at)}. Membuat link baru membatalkan link lama.</p>{/if}

      {#if invite}
        <div class="notice" style="margin: 12px 0 0">
          Kirim link ini ke {model.name} (berlaku sampai {formatDate(invite.expires)}, sekali pakai):
          <div class="link-box">
            <input readonly value={invite.url} aria-label="Link undangan" />
            <button class="btn secondary" onclick={() => copy(invite!.url, 'invite')}>{copied === 'invite' ? 'Tersalin' : 'Salin'}</button>
          </div>
        </div>
      {/if}

      <div class="actions" style="margin-top: 12px">
        <button class="btn secondary" disabled={busy} onclick={makeInvite}>{account ? 'Buat link reset akun' : 'Buat link undangan'}</button>
        {#if account}<button class="btn danger" onclick={revoke}>Cabut akses</button>{/if}
      </div>
    </div>
  </div>
</div>
