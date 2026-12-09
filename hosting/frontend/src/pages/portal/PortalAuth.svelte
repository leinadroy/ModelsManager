<script lang="ts">
  // Model portal sign-in, and the one-time invite page where a model sets their email and password.
  import { untrack } from 'svelte'
  import { api, errorText, formData } from '../../lib/api.svelte'
  import { go } from '../../lib/router.svelte'

  let { token, agency }: { token?: string; agency: string } = $props()

  let error = $state('')
  let busy = $state(false)
  let invite = $state<{ model_name: string; email: string | null }>()
  let inviteError = $state('')

  function loadInvite(token?: string) {
    if (!token) return
    api
      .get<{ model_name: string; email: string | null }>(`portal/invite/${token}`)
      .then((i) => (invite = i))
      .catch((e) => (inviteError = errorText(e)))
  }
  loadInvite(untrack(() => token))

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    const data = formData(e.currentTarget as HTMLFormElement)
    if (token && data.password !== data.password2) {
      error = 'Konfirmasi password tidak sama.'
      return
    }
    busy = true
    error = ''
    try {
      await api.post(token ? `portal/invite/${token}` : 'portal/login', data)
      go('/portal')
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }
</script>

<div class="auth-page">
  <div class="card auth-card">
    <p class="brand-kicker">{agency} · Portal Model</p>
    {#if !token}
      <h1>Masuk</h1>
      <p class="small muted" style="margin-top: 8px">Untuk model {agency}. Belum punya akun? Minta link undangan ke agensi.</p>
      <form onsubmit={submit}>
        {#if error}<div class="alert" role="alert" style="margin: 0">{error}</div>{/if}
        <fieldset disabled={busy} style="display: grid; gap: 16px">
          <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email" /></label>
          <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password" /></label>
          <button class="btn" type="submit">Masuk</button>
        </fieldset>
      </form>
    {:else if inviteError}
      <h1>Link tidak bisa dipakai</h1>
      <div class="alert" style="margin-top: 16px">{inviteError}</div>
      <a class="btn secondary" href="#/portal/login">Ke halaman login</a>
    {:else if !invite}
      <div class="loading">Memeriksa link…</div>
    {:else}
      <h1>Halo, {invite.model_name}</h1>
      <p class="small muted" style="margin-top: 8px">
        {invite.email ? 'Atur ulang email dan password akun portalmu.' : 'Buat akun untuk mengisi data diri dan portofoliomu.'}
        Link ini hanya bisa dipakai sekali.
      </p>
      <form onsubmit={submit}>
        {#if error}<div class="alert" role="alert" style="margin: 0">{error}</div>{/if}
        <fieldset disabled={busy} style="display: grid; gap: 16px">
          <label class="field"><span>Email (untuk login)</span><input name="email" type="email" required autocomplete="email" value={invite.email ?? ''} /></label>
          <label class="field"><span>Password (min. 8 karakter)</span><input name="password" type="password" minlength="8" required autocomplete="new-password" /></label>
          <label class="field"><span>Ulangi password</span><input name="password2" type="password" minlength="8" required autocomplete="new-password" /></label>
          <button class="btn" type="submit">{invite.email ? 'Simpan dan masuk' : 'Buat akun'}</button>
        </fieldset>
      </form>
    {/if}
  </div>
</div>
