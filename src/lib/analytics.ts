import type { Locale } from './locales'
import { stripLocale } from './localeRouting'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
const visitorStorageKey = 'ora_analytics_visitor_id'
const sessionStorageKey = 'ora_analytics_session_id'
const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

type DeviceType = 'desktop' | 'mobile' | 'tablet'
type BrowserKind =
  | 'chrome'
  | 'safari'
  | 'edge'
  | 'firefox'
  | 'samsung'
  | 'opera'
  | 'other'
type OsKind =
  | 'windows'
  | 'macos'
  | 'ios'
  | 'android'
  | 'linux'
  | 'chromeos'
  | 'other'

function randomId() {
  const cryptoObj = globalThis.crypto as
    | (Crypto & { randomUUID?: () => string })
    | undefined
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (char) => {
    const value = Math.floor(Math.random() * 16)
    const nibble = char === 'x' ? value : (value & 0x3) | 0x8
    return nibble.toString(16)
  })
}

let memoryVisitorId = ''
let memorySessionId = ''

function getVisitorId() {
  try {
    const stored = window.localStorage.getItem(visitorStorageKey)
    if (stored && uuidPattern.test(stored)) return stored
    const created = randomId()
    window.localStorage.setItem(visitorStorageKey, created)
    return created
  } catch {
    if (!memoryVisitorId) memoryVisitorId = randomId()
    return memoryVisitorId
  }
}

function getSessionId() {
  try {
    const stored = window.sessionStorage.getItem(sessionStorageKey)
    if (stored && uuidPattern.test(stored)) return stored
    const created = randomId()
    window.sessionStorage.setItem(sessionStorageKey, created)
    return created
  } catch {
    if (!memorySessionId) memorySessionId = randomId()
    return memorySessionId
  }
}

function detectDeviceType(): DeviceType {
  const ua = navigator.userAgent || ''
  const touchMac =
    /Macintosh/i.test(ua) &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1
  const isTablet =
    /iPad/i.test(ua) ||
    touchMac ||
    /Tablet|PlayBook|Silk/i.test(ua) ||
    (/Android/i.test(ua) && !/Mobile/i.test(ua))
  if (isTablet) return 'tablet'
  if (
    /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(
      ua,
    )
  ) {
    return 'mobile'
  }
  return 'desktop'
}

function detectBrowser(): BrowserKind {
  const ua = navigator.userAgent || ''
  if (/Edg\/|EdgA\/|EdgiOS\//.test(ua)) return 'edge'
  if (/OPR\/|Opera/.test(ua)) return 'opera'
  if (/SamsungBrowser\//.test(ua)) return 'samsung'
  if (/Firefox\/|FxiOS\//.test(ua)) return 'firefox'
  if (/Chrome\/|CriOS\//.test(ua)) return 'chrome'
  if (/Safari\//.test(ua)) return 'safari'
  return 'other'
}

function detectOs(): OsKind {
  const ua = navigator.userAgent || ''
  const touchMac =
    /Macintosh/i.test(ua) &&
    typeof navigator.maxTouchPoints === 'number' &&
    navigator.maxTouchPoints > 1
  if (/iPhone|iPad|iPod/i.test(ua) || touchMac) return 'ios'
  if (/Android/i.test(ua)) return 'android'
  if (/CrOS/i.test(ua)) return 'chromeos'
  if (/Windows/i.test(ua)) return 'windows'
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macos'
  if (/Linux/i.test(ua)) return 'linux'
  return 'other'
}

function getExternalReferrerHost() {
  try {
    if (!document.referrer) return ''
    const referrer = new URL(document.referrer)
    if (referrer.hostname === window.location.hostname) return ''
    return referrer.hostname.toLowerCase().replace(/^www\./, '').slice(0, 120)
  } catch {
    return ''
  }
}

function getUtmSource() {
  try {
    return (
      new URLSearchParams(window.location.search)
        .get('utm_source')
        ?.trim()
        .toLowerCase()
        .slice(0, 80) ?? ''
    )
  } catch {
    return ''
  }
}

async function sendRpc(
  name: string,
  payload: Record<string, string | number | null>,
  keepalive = true,
) {
  if (!supabaseUrl || !supabaseAnonKey) return
  try {
    await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
      method: 'POST',
      keepalive,
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })
  } catch {
    // Analytics must never interfere with the customer experience.
  }
}

export function normalizeAnalyticsPath(pathname: string) {
  const stripped = stripLocale(pathname)
  if (!stripped || stripped === '/' || stripped === '/preview') return '/'
  if (
    stripped.startsWith('/providers/') &&
    stripped.length > '/providers/'.length
  ) {
    return '/providers/:id'
  }
  return stripped.replace(/\/+$/, '') || '/'
}

export function shouldTrackAnalyticsPath(pathname: string) {
  return !(pathname === '/admin' || pathname.startsWith('/admin/'))
}

export function startPageAnalytics(route: string, locale: Locale) {
  const viewId = randomId()
  const visitorId = getVisitorId()
  const sessionId = getSessionId()

  void sendRpc('track_site_pageview', {
    p_view_id: viewId,
    p_visitor_id: visitorId,
    p_session_id: sessionId,
    p_path: route,
    p_locale: locale,
    p_device_type: detectDeviceType(),
    p_browser: detectBrowser(),
    p_os: detectOs(),
    p_referrer_host: getExternalReferrerHost(),
    p_utm_source: getUtmSource(),
  })

  let activeStartedAt: number | null =
    document.visibilityState === 'visible' ? Date.now() : null
  let accumulatedMs = 0
  let maxScrollDepth = 0
  let finalized = false

  const currentDurationSeconds = () =>
    Math.max(
      0,
      Math.floor(
        (accumulatedMs +
          (activeStartedAt === null ? 0 : Date.now() - activeStartedAt)) /
          1000,
      ),
    )

  const updateScrollDepth = () => {
    const root = document.documentElement
    const scrollable = root.scrollHeight - window.innerHeight
    const depth =
      scrollable <= 0
        ? 100
        : Math.round((window.scrollY / scrollable) * 100)
    maxScrollDepth = Math.max(
      maxScrollDepth,
      Math.min(100, Math.max(0, depth)),
    )
  }

  const sendDuration = () => {
    void sendRpc('track_site_pageview_duration', {
      p_view_id: viewId,
      p_duration_seconds: currentDurationSeconds(),
      p_scroll_depth: maxScrollDepth,
    })
  }

  const onVisibilityChange = () => {
    if (document.visibilityState === 'hidden') {
      if (activeStartedAt !== null) {
        accumulatedMs += Date.now() - activeStartedAt
        activeStartedAt = null
      }
      sendDuration()
      return
    }
    if (activeStartedAt === null) activeStartedAt = Date.now()
    sendDuration()
  }

  const onPageHide = () => sendDuration()
  const onScroll = () => updateScrollDepth()
  const heartbeat = window.setInterval(() => {
    if (document.visibilityState === 'visible' && activeStartedAt !== null) {
      sendDuration()
    }
  }, 20000)

  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('pagehide', onPageHide)
  document.addEventListener('visibilitychange', onVisibilityChange)
  updateScrollDepth()

  return () => {
    if (finalized) return
    finalized = true
    window.clearInterval(heartbeat)
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('pagehide', onPageHide)
    document.removeEventListener('visibilitychange', onVisibilityChange)
    if (activeStartedAt !== null) {
      accumulatedMs += Date.now() - activeStartedAt
      activeStartedAt = null
    }
    sendDuration()
  }
}
