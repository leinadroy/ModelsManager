<script lang="ts">
  // Entry point for everything under #/portal. Independent of the staff login.
  import { api, errorText, session } from '../../lib/api.svelte'
  import { go, type Route } from '../../lib/router.svelte'
  import type { PortalData } from '../../lib/types'
  import PortalAuth from './PortalAuth.svelte'
  import PortalHome from './PortalHome.svelte'

  let { route }: { route: Extract<Route, { page: 'portal' | 'portal-login' | 'portal-invite' }> } = $props()

  let data = $state<PortalData>()
  let error = $state('')

  api
    .get<PortalData>('portal/me')
    .then((d) => {
      data = d
      session.csrf = d.csrf
      if (route.page === 'portal' && !d.account) go('/portal/login')
      if (route.page === 'portal-login' && d.account) go('/portal')
    })
    .catch((e) => (error = errorText(e)))
</script>

{#if error}
  <div class="auth-page"><div class="card auth-card"><div class="alert">{error}</div></div></div>
{:else if !data}
  <div class="loading">Memuat…</div>
{:else if route.page === 'portal-invite'}
  <PortalAuth token={route.token} agency={data.agency} />
{:else if route.page === 'portal' && data.account && data.model}
  <PortalHome bind:data />
{:else}
  <PortalAuth agency={data.agency} />
{/if}
