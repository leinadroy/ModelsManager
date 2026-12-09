<script lang="ts">
  import { api, errorText, formData, session } from '../lib/api.svelte'
  import type { User } from '../lib/types'

  let error = $state('')
  let busy = $state(false)

  async function submit(e: SubmitEvent) {
    e.preventDefault()
    busy = true
    error = ''
    try {
      const res = await api.post<{ user: User }>('auth/login', formData(e.currentTarget as HTMLFormElement))
      session.user = res.user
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
    <h1>Masuk</h1>
    <form onsubmit={submit}>
      {#if error}<div class="alert" role="alert" style="margin: 0">{error}</div>{/if}
      <fieldset disabled={busy} style="display: grid; gap: 16px">
        <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email" /></label>
        <label class="field"><span>Password</span><input name="password" type="password" required autocomplete="current-password" /></label>
        <button class="btn" type="submit">Masuk</button>
      </fieldset>
    </form>
  </div>
</div>
