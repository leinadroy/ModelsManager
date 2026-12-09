<script lang="ts">
  import { api, errorText, session } from '../lib/api.svelte'
  import { formatDate } from '../lib/format'
  import type { User } from '../lib/types'
  import PageHeader from '../components/PageHeader.svelte'

  type Row = User & { created_at: string }
  let users = $state<Row[]>()
  let error = $state('')

  function load() {
    api.get<Row[]>('users').then((u) => (users = u)).catch((e) => (error = errorText(e)))
  }
  load()

  async function remove(u: Row) {
    if (!confirm(`Hapus akun ${u.name} (${u.email})? Dia tidak bisa login lagi.`)) return
    error = ''
    try {
      await api.post(`users/${u.id}/delete`)
      load()
    } catch (e) {
      error = errorText(e)
    }
  }
</script>

<PageHeader title="Staf" subtitle={users ? `${users.length} akun` : ''}>
  {#snippet actions()}
    {#if session.user?.role === 'admin'}<a class="btn" href="#/users/new">+ Tambah staf</a>{/if}
  {/snippet}
</PageHeader>

{#if error}<div class="alert" role="alert">{error}</div>{/if}

{#if !users}
  {#if !error}<div class="loading">Memuat…</div>{/if}
{:else}
  <div class="table-wrap">
    <table>
      <thead>
        <tr><th>Nama</th><th>Email</th><th>Role</th><th>Dibuat</th><th class="right">Aksi</th></tr>
      </thead>
      <tbody>
        {#each users as u (u.id)}
          {@const isMe = u.id === session.user?.id}
          <tr>
            <td>
              <a class="link" style="font-weight: 500" href="#/users/{u.id}">{u.name}</a>
              {#if isMe}<span class="small muted"> · kamu</span>{/if}
            </td>
            <td class="muted">{u.email}</td>
            <td><span class="badge {u.role === 'admin' ? 'role-admin' : 'role-staff'}">{u.role === 'admin' ? 'Admin' : 'Staf'}</span></td>
            <td class="muted nowrap">{formatDate(u.created_at)}</td>
            <td class="right nowrap">
              <a class="btn secondary" href="#/users/{u.id}">Edit</a>
              {#if !isMe}<button class="btn danger" onclick={() => remove(u)}>Hapus</button>{/if}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <p class="small muted" style="margin-top: 12px">
    <strong>Admin</strong>: semua akses, termasuk mengelola akun staf dan role. <strong>Staf</strong>: kelola model, klien, booking, dan kalender, dan
    hanya bisa mengubah akunnya sendiri.
  </p>
{/if}
