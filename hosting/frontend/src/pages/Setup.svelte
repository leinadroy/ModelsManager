<script lang="ts">
  import { api, errorText, formData, session } from '../lib/api.svelte'
  import type { User } from '../lib/types'

  let error = $state('')
  let busy = $state(false)

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    const data = formData(e.currentTarget as HTMLFormElement)
    if (data.password !== data.password2) {
      error = 'Konfirmasi password tidak sama.'
      return
    }
    busy = true
    error = ''
    try {
      const res = await api.post<{ user: User }>('auth/setup', data)
      session.user = res.user
      session.needsSetup = false
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }
</script>

<div class="auth-page">
  <div class="card auth-card">
    <p class="brand-kicker">Model Agency</p>
    <h1>Buat akun admin</h1>
    <p class="small muted" style="margin-top: 8px">Belum ada user. Akun pertama ini jadi admin. Halaman ini hilang setelah akun dibuat.</p>
    <form onsubmit={submit}>
      {#if error}<div class="alert" role="alert" style="margin: 0">{error}</div>{/if}
      <fieldset disabled={busy} style="display: grid; gap: 16px">
        <label class="field"><span>Nama</span><input name="name" required autocomplete="name" /></label>
        <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email" /></label>
        <label class="field"><span>Password (min. 8 karakter)</span><input name="password" type="password" minlength="8" required autocomplete="new-password" /></label>
        <label class="field"><span>Ulangi password</span><input name="password2" type="password" minlength="8" required autocomplete="new-password" /></label>
        <button class="btn" type="submit">Buat admin</button>
      </fieldset>
    </form>
  </div>
</div>
