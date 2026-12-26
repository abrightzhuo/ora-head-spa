import { useEffect, useState } from 'react'
import {
  normalizeAnalyticsPath,
  shouldTrackAnalyticsPath,
  startPageAnalytics,
} from '../lib/analytics'
import { useSiteStore } from '../store/useSiteStore'

const locationChangeEvent = 'ora:analytics-locationchange'

function installHistoryHooks() {
  const flaggedWindow = window as Window & {
    __oraAnalyticsHistoryHooked?: boolean
  }
  if (flaggedWindow.__oraAnalyticsHistoryHooked) return
  flaggedWindow.__oraAnalyticsHistoryHooked = true

  const wrap = (method: 'pushState' | 'replaceState') => {
    const original = window.history[method].bind(window.history)
    window.history[method] = (
      data: unknown,
      unused: string,
      url?: string | URL | null,
    ) => {
      original(data, unused, url)
      window.dispatchEvent(new Event(locationChangeEvent))
    }
  }

  wrap('pushState')
  wrap('replaceState')
}

export function SiteAnalyticsTracker() {
  const locale = useSiteStore((state) => state.locale)
  const [pathname, setPathname] = useState(() => window.location.pathname)

  useEffect(() => {
    installHistoryHooks()
    const syncLocation = () => setPathname(window.location.pathname)
    window.addEventListener('popstate', syncLocation)
    window.addEventListener(locationChangeEvent, syncLocation)
    return () => {
      window.removeEventListener('popstate', syncLocation)
      window.removeEventListener(locationChangeEvent, syncLocation)
    }
  }, [])

  useEffect(() => {
    if (!shouldTrackAnalyticsPath(pathname)) return
    return startPageAnalytics(normalizeAnalyticsPath(pathname), locale)
  }, [pathname, locale])

  return null
}
