<script lang="ts">
  import { api, errorText, session } from './lib/api.svelte'
  import { match, router } from './lib/router.svelte'
  import type { User } from './lib/types'
  import Login from './pages/Login.svelte'
  import Setup from './pages/Setup.svelte'
  import Dashboard from './pages/Dashboard.svelte'
  import Models from './pages/Models.svelte'
  import ModelForm from './pages/ModelForm.svelte'
  import ModelDetail from './pages/ModelDetail.svelte'
  import Clients from './pages/Clients.svelte'
  import ClientPage from './pages/ClientPage.svelte'
  import Bookings from './pages/Bookings.svelte'
  import BookingForm from './pages/BookingForm.svelte'
  import Calendar from './pages/Calendar.svelte'
  import Approvals from './pages/Approvals.svelte'
  import Users from './pages/Users.svelte'
  import UserForm from './pages/UserForm.svelte'
  import Portal from './pages/portal/Portal.svelte'

  let bootError = $state('')

  api
    .get<{ user: User | null; csrf: string; needsSetup: boolean }>('auth/me')
    .then((me) => {
      session.user = me.user
      session.needsSetup = me.needsSetup
      session.ready = true
    })
    .catch((e) => (bootError = errorText(e)))

  const route = $derived(match(router.path))

  const nav = [
    { href: '#/', label: 'Dashboard', active: (p: string) => p === '/' },
    { href: '#/models', label: 'Model', active: (p: string) => p.startsWith('/models') },
    { href: '#/clients', label: 'Klien', active: (p: string) => p.startsWith('/clients') },
    { href: '#/bookings', label: 'Booking', active: (p: string) => p.startsWith('/bookings') },
    { href: '#/calendar', label: 'Kalender', active: (p: string) => p.startsWith('/calendar') },
    { href: '#/approvals', label: 'Persetujuan', active: (p: string) => p.startsWith('/approvals') },
    { href: '#/users', label: 'Staf', active: (p: string) => p.startsWith('/users'), adminOnly: true },
  ]
  // The API enforces roles; hiding the link just keeps the menu tidy for staff.
  const visibleNav = $derived(nav.filter((item) => !item.adminOnly || session.user?.role === 'admin'))

  async function logout() {
    await api.post('auth/logout').catch(() => {})
    session.user = null
    location.hash = '/'
  }
</script>

{#if bootError}
  <div class="auth-page"><div class="card auth-card"><div class="alert">{bootError}</div><p class="small muted">Cek koneksi database di api/config.php.</p></div></div>
{:else if !session.ready}
  <div class="loading">Memuat…</div>
{:else if route.page === 'portal' || route.page === 'portal-login' || route.page === 'portal-invite'}
  {#key router.key}<Portal {route} />{/key}
{:else if session.needsSetup}
  <Setup />
{:else if !session.user}
  <Login />
{:else}
  <div class="shell">
    <aside class="sidebar">
      <p class="brand-kicker">Model Agency</p>
      <p class="brand">Manager</p>
      <nav class="nav">
        {#each visibleNav as item (item.href)}
          <a href={item.href} class:active={item.active(router.path)}>{item.label}</a>
        {/each}
      </nav>
      <div class="me">
        <p class="truncate" style="font-weight: 500">{session.user.name}</p>
        <p class="truncate small muted">{session.user.email} · {session.user.role === 'admin' ? 'Admin' : 'Staf'}</p>
        <a class="small link" style="display: inline-block; margin-top: 6px; color: var(--soft)" href="#/users/{session.user.id}">Akun saya</a>
        <span class="small muted"> · </span>
        <button onclick={logout}>Keluar</button>
      </div>
    </aside>
    <main class="content">
      <div class="container">
        {#key router.key}
          {#if route.page === 'dashboard'}<Dashboard />
          {:else if route.page === 'models'}<Models />
          {:else if route.page === 'model-new'}<ModelForm />
          {:else if route.page === 'model-edit'}<ModelForm id={route.id} />
          {:else if route.page === 'model'}<ModelDetail id={route.id} />
          {:else if route.page === 'clients'}<Clients />
          {:else if route.page === 'client-new'}<ClientPage />
          {:else if route.page === 'client'}<ClientPage id={route.id} />
          {:else if route.page === 'bookings'}<Bookings />
          {:else if route.page === 'booking-new'}<BookingForm />
          {:else if route.page === 'booking'}<BookingForm id={route.id} />
          {:else if route.page === 'calendar'}<Calendar />
          {:else if route.page === 'approvals'}<Approvals />
          {:else if route.page === 'users'}<Users />
          {:else if route.page === 'user-new'}<UserForm />
          {:else if route.page === 'user'}<UserForm id={route.id} />
          {:else}<div class="empty">Halaman tidak ditemukan. <a class="link" href="#/">Ke dashboard</a></div>
          {/if}
        {/key}
      </div>
    </main>
  </div>
{/if}
