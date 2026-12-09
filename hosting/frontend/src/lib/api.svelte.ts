import type { User } from './types'

/** Signed-in state, shared by every page. */
export const session = $state<{ ready: boolean; user: User | null; csrf: string; needsSetup: boolean }>({
  ready: false,
  user: null,
  csrf: '',
  needsSetup: false,
})

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

// The app runs at <site>/app/ and the API at <site>/api/. Relative, so the site
// works in the domain root or in a subfolder.
const BASE = '../api/'

type Query = Record<string, string | number | null | undefined>

function url(route: string, query?: Query) {
  const qs = new URLSearchParams({ r: route })
  for (const [k, v] of Object.entries(query ?? {})) {
    if (v !== null && v !== undefined && v !== '') qs.set(k, String(v))
  }
  return `${BASE}?${qs}`
}

async function request<T>(route: string, init: RequestInit, query?: Query): Promise<T> {
  let res: Response
  try {
    res = await fetch(url(route, query), { credentials: 'same-origin', ...init })
  } catch {
    throw new ApiError('Tidak bisa terhubung ke server.', 0)
  }
  const data = await res.json().catch(() => ({ error: `Server error (HTTP ${res.status}).` }))
  if (res.status === 401 && !route.startsWith('auth/')) session.user = null
  if (!res.ok) throw new ApiError(data?.error ?? `HTTP ${res.status}`, res.status)
  if (data && typeof data === 'object' && 'csrf' in data) session.csrf = data.csrf
  return data as T
}

export const api = {
  get: <T>(route: string, query?: Query) => request<T>(route, { method: 'GET' }, query),

  post: <T = { id?: number; ok?: boolean }>(route: string, body: Record<string, unknown> = {}) =>
    request<T>(route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': session.csrf },
      body: JSON.stringify(body),
    }),

  upload: <T = { ok: boolean }>(route: string, form: FormData) =>
    request<T>(route, { method: 'POST', headers: { 'X-CSRF-Token': session.csrf }, body: form }),
}

export const photoUrl = (id: number) => url(`photos/${id}`)
export const portalPhotoUrl = (id: number) => url(`portal/photos/${id}`)

/** Absolute URL of a page in the site root, one level above the app (works in the domain root or a subfolder). */
export function siteUrl(path: string): string {
  return new URL(`../${path}`, location.origin + location.pathname).href
}
const appUrl = () => location.origin + location.pathname
export const portfolioUrl = (slug: string) => siteUrl(`portfolio/?m=${encodeURIComponent(slug)}`)
export const inviteUrl = (token: string) => `${appUrl()}#/portal/invite/${token}`

/** Form fields as a plain object (checkboxes are present only when ticked). */
export function formData(form: HTMLFormElement): Record<string, string> {
  const out: Record<string, string> = {}
  new FormData(form).forEach((v, k) => {
    if (typeof v === 'string') out[k] = v
  })
  return out
}

export function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e)
}
