import { useEffect, useState } from 'react'
import { BookingV2 } from './BookingV2'
import { useSiteStore, type Locale } from '../store/useSiteStore'

type SquareConfig = {
  enabled: boolean
  appointments?: {
    ready: boolean
    reason: string | null
  }
}

const copy: Record<Locale, { loading: string; fallback: string }> = {
  zh: {
    loading: '正在加载在线预约...',
    fallback:
      'Square Appointments 尚未启用或凭据尚未配置，当前使用 ORA 原有在线预约流程；启用后本页会自动切换为 Square 预约。',
  },
  'zh-TW': {
    loading: '正在載入線上預約...',
    fallback:
      'Square Appointments 尚未啟用或憑證尚未設定，目前使用 ORA 原有的線上預約流程；啟用後本頁會自動切換為 Square 預約。',
  },
  en: {
    loading: 'Loading online booking...',
    fallback:
      "Square Appointments isn't enabled or configured yet, so this page is using ORA's existing booking flow. It will switch to Square Appointments automatically once enabled.",
  },
  es: {
    loading: 'Cargando reservas en línea...',
    fallback:
      'Square Appointments aún no está habilitado o configurado, así que esta página usa el sistema de reservas actual de ORA. Se cambiará automáticamente a Square Appointments cuando esté activado.',
  },
  fr: {
    loading: 'Chargement de la réservation en ligne...',
    fallback:
      "Square Appointments n'est pas encore activé ou configuré ; cette page utilise donc le système de réservation actuel d'ORA. Elle passera automatiquement à Square Appointments une fois activé.",
  },
  ja: {
    loading: 'オンライン予約を読み込んでいます...',
    fallback:
      'Square Appointments はまだ有効化・設定されていないため、現在は ORA の既存予約システムを表示しています。有効化すると自動的に Square Appointments に切り替わります。',
  },
  ko: {
    loading: '온라인 예약을 불러오는 중...',
    fallback:
      'Square Appointments가 아직 활성화 또는 설정되지 않아 현재는 ORA의 기존 예약 시스템을 사용합니다. 활성화되면 자동으로 Square Appointments로 전환됩니다.',
  },
  de: {
    loading: 'Online-Buchung wird geladen...',
    fallback:
      'Square Appointments ist noch nicht aktiviert oder konfiguriert. Daher verwendet diese Seite vorerst die bestehende ORA-Buchung. Sobald aktiviert, wird automatisch auf Square Appointments umgestellt.',
  },
  ru: {
    loading: 'Загрузка онлайн-записи...',
    fallback:
      'Square Appointments ещё не включён или не настроен, поэтому страница использует текущую систему бронирования ORA. После включения она автоматически переключится на Square Appointments.',
  },
}

export function SquareBookingSection() {
  const locale = useSiteStore((state) => state.locale)
  const [config, setConfig] = useState<SquareConfig | null | undefined>(
    undefined,
  )

  useEffect(() => {
    let cancelled = false
    fetch('/api/square-config')
      .then((response) => {
        if (!response.ok) throw new Error('square_config_unavailable')
        return response.json() as Promise<SquareConfig>
      })
      .then((result) => {
        if (!cancelled) setConfig(result)
      })
      .catch(() => {
        if (!cancelled) setConfig(null)
      })
    return () => {
      cancelled = true
    }
  }, [])

  if (config === undefined) {
    return (
      <section className="booking" id="booking">
        <div className="booking__glow" aria-hidden="true" />
        <div className="section-shell">
          <p className="booking-square-notice" role="status">
            {copy[locale].loading}
          </p>
        </div>
      </section>
    )
  }

  if (config?.appointments?.ready) {
    return <BookingV2 squareMode />
  }

  return <BookingV2 notice={copy[locale].fallback} />
}
