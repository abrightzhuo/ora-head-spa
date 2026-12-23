import { localePath } from './localeRouting'
import type { Locale } from './locales'

export const WAITLIST_QUERY_KEY = 'waitlist'

export function hasWaitlistQuery() {
  if (typeof window === 'undefined') return false
  return (
    new URLSearchParams(window.location.search).get(WAITLIST_QUERY_KEY) === '1'
  )
}

export function clearWaitlistQuery() {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (!url.searchParams.has(WAITLIST_QUERY_KEY)) return
  url.searchParams.delete(WAITLIST_QUERY_KEY)
  window.history.replaceState(
    window.history.state,
    '',
    `${url.pathname}${url.search}${url.hash}`,
  )
}

export function waitlistAuthPath(locale: Locale) {
  return `${localePath(locale, '/account-lite')}?${WAITLIST_QUERY_KEY}=1`
}

export function waitlistRedirectUrl(locale: Locale) {
  // Keep this identical to the redirect URL used before the waitlist existed:
  // Supabase Auth validates it against the project's Redirect URLs allow-list.
  return `${window.location.origin}/account?lang=${locale}`
}
