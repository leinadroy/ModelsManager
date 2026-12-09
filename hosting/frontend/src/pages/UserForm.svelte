<script lang="ts">
  import { untrack } from 'svelte'
  import { api, errorText, formData, session } from '../lib/api.svelte'
  import { go } from '../lib/router.svelte'
  import { ROLES, type Role, type User } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  let { id }: { id?: number } = $props()

  let user = $state<Partial<User> & { is_me?: boolean; can_set_role?: boolean }>({})
  // Staff can't open the staff list, so send them back to the dashboard.
  const back = $derived(session.user?.role === 'admin' ? '/users' : '/')
  const showRole = $derived(!id || !!user.can_set_role)
  let role = $state<Role>('staff')
  let loaded = $state(false)
  let error = $state('')
  let busy = $state(false)

  // Pages remount on every route change (see App.svelte), so id is read once.
  function load(id?: number) {
    if (!id) {
      loaded = true
      return
    }
    api
      .get<User & { is_me: boolean; can_set_role: boolean }>(`users/${id}`)
      .then((u) => {
        user = u
        role = u.role
        loaded = true
      })
      .catch((e) => (error = errorText(e)))
  }
  load(untrack(() => id))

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
      const res = await api.post<{ id: number; user?: User | null }>(id ? `users/${id}/update` : 'users', data)
      if (res.user) session.user = res.user // own name/email changed
      go(back)
    } catch (err) {
      error = errorText(err)
    } finally {
      busy = false
    }
  }
</script>

<PageHeader title={id ? `Edit ${user.name ?? ''}` : 'Tambah staf'} subtitle={user.is_me ? 'Akun kamu' : undefined} />

{#if !loaded}
  {#if error}<div class="alert">{error}</div>{:else}<div class="loading">Memuat…</div>{/if}
{:else}
  <form onsubmit={submit} autocomplete="off">
    {#if error}<div class="alert" role="alert">{error}</div>{/if}
    <fieldset disabled={busy}>
      <div class="card">
        <h2>Akun</h2>
        <div class="grid cols-2">
          <label class="field"><span>Nama</span><input name="name" required value={user.name ?? ''} /></label>
          <label class="field"><span>Email (untuk login)</span><input name="email" type="email" required value={user.email ?? ''} /></label>
        </div>
      </div>

      <div class="card">
        <h2>Role</h2>
        {#if showRole}
          <div class="grid cols-2">
            {#each ROLES as r (r.value)}
              <label class="card" style="display: flex; gap: 12px; align-items: flex-start; margin: 0; cursor: pointer; padding: 14px">
                <input type="radio" name="role" value={r.value} bind:group={role} style="width: 16px; margin-top: 2px" />
                <span><strong>{r.label}</strong><span class="small muted" style="display: block; margin-top: 2px">{r.help}</span></span>
              </label>
            {/each}
          </div>
        {:else}
          <p class="small">
            <span class="badge {user.role === 'admin' ? 'role-admin' : 'role-staff'}">{user.role === 'admin' ? 'Admin' : 'Staf'}</span>
            <span class="muted">
              {user.is_me ? `Role akunmu hanya bisa diubah oleh ${user.role === 'admin' ? 'admin lain' : 'admin'}.` : ''}
            </span>
          </p>
        {/if}
      </div>

      <div class="card">
        <h2>{id ? 'Ganti password' : 'Password'}</h2>
        {#if id}<p class="small muted" style="margin: -8px 0 16px">Kosongkan kalau password tidak diganti.</p>{/if}
        <div class="grid cols-2">
          {#if user.is_me}
            <label class="field span-all"><span>Password saat ini (wajib kalau ganti password)</span>
              <input name="current_password" type="password" autocomplete="current-password" />
            </label>
          {/if}
          <label class="field"><span>Password baru (min. 8 karakter)</span>
            <input name="password" type="password" minlength="8" required={!id} autocomplete="new-password" />
          </label>
          <label class="field"><span>Ulangi password baru</span>
            <input name="password2" type="password" minlength="8" required={!id} autocomplete="new-password" />
          </label>
        </div>
      </div>

      <div class="form-actions">
        <button class="btn" type="submit">Simpan</button>
        <a class="btn secondary" href="#{back}">Batal</a>
      </div>
    </fieldset>
  </form>
{/if}
