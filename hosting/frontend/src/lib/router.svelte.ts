// Hash routing (#/models/1) works on any hosting without rewrite rules.

export const router = $state({ path: '/', query: new URLSearchParams(), key: '' })

function read() {
  const hash = location.hash.replace(/^#/, '') || '/'
  const [path, qs = ''] = hash.split('?')
  router.path = path || '/'
  router.query = new URLSearchParams(qs)
  router.key = hash
}

window.addEventListener('hashchange', read)
read()

export function go(path: string) {
  location.hash = path
}

/** href for a route, with empty query values dropped. */
export function href(path: string, query?: Record<string, string | number | null | undefined>) {
  const qs = new URLSearchParams()
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== null && v !== undefined && v !== '') qs.set(k, String(v))
  }
  const s = qs.toString()
  return `#${path}${s ? `?${s}` : ''}`
}

export type Route =
  | { page: 'dashboard' }
  | { page: 'models' }
  | { page: 'model-new' }
  | { page: 'model'; id: number }
  | { page: 'model-edit'; id: number }
  | { page: 'clients' }
  | { page: 'client-new' }
  | { page: 'client'; id: number }
  | { page: 'bookings' }
  | { page: 'booking-new' }
  | { page: 'booking'; id: number }
  | { page: 'calendar' }
  | { page: 'approvals' }
  | { page: 'users' }
  | { page: 'user-new' }
  | { page: 'user'; id: number }
  | { page: 'portal' }
  | { page: 'portal-login' }
  | { page: 'portal-invite'; token: string }
  | { page: 'not-found' }

export function match(path: string): Route {
  let m: RegExpMatchArray | null
  if (path === '/') return { page: 'dashboard' }
  if (path === '/models') return { page: 'models' }
  if (path === '/models/new') return { page: 'model-new' }
  if ((m = path.match(/^\/models\/(\d+)$/))) return { page: 'model', id: +m[1] }
  if ((m = path.match(/^\/models\/(\d+)\/edit$/))) return { page: 'model-edit', id: +m[1] }
  if (path === '/clients') return { page: 'clients' }
  if (path === '/clients/new') return { page: 'client-new' }
  if ((m = path.match(/^\/clients\/(\d+)$/))) return { page: 'client', id: +m[1] }
  if (path === '/bookings') return { page: 'bookings' }
  if (path === '/bookings/new') return { page: 'booking-new' }
  if ((m = path.match(/^\/bookings\/(\d+)$/))) return { page: 'booking', id: +m[1] }
  if (path === '/calendar') return { page: 'calendar' }
  if (path === '/approvals') return { page: 'approvals' }
  if (path === '/portal') return { page: 'portal' }
  if (path === '/portal/login') return { page: 'portal-login' }
  if ((m = path.match(/^\/portal\/invite\/([a-f0-9]{64})$/))) return { page: 'portal-invite', token: m[1] }
  if (path === '/users') return { page: 'users' }
  if (path === '/users/new') return { page: 'user-new' }
  if ((m = path.match(/^\/users\/(\d+)$/))) return { page: 'user', id: +m[1] }
  return { page: 'not-found' }
}
