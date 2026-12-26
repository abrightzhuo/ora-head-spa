import { useCallback, useEffect, useMemo, useState } from 'react'
import { Mail, RefreshCw, Search } from 'lucide-react'
import { formatEasternDateTime } from '../../lib/dateTime'
import { supabase } from '../../lib/supabase'

type Props = {
  locale: 'zh' | 'en'
}

type WaitlistEntry = {
  email: string
  full_name: string
  phone: string
  locale: string
  created_at: string
}

const knownLocales = [
  'en',
  'zh',
  'zh-TW',
  'es',
  'fr',
  'ja',
  'ko',
  'de',
  'ru',
] as const

const labels = {
  zh: {
    title: '候补名单',
    note: '查看通过 Coming soon 页面加入候补的用户。',
    searchPlaceholder: '搜索姓名、邮箱或电话',
    searchLabel: '搜索候补姓名、邮箱或电话',
    localeFilter: '按语言筛选',
    allLocales: '全部语言',
    refresh: '刷新',
    refreshing: '刷新中',
    loading: '正在加载候补名单…',
    emptyTitle: '还没有候补记录',
    emptyNote: '当顾客点击 Join the waitlist 后，会显示在这里。',
    noMatchTitle: '没有符合条件的记录',
    noMatchNote: '请调整搜索关键词或语言筛选。',
    error: '候补名单加载失败，请重试。',
    count: (filtered: number, total: number) =>
      filtered === total ? `共 ${total} 人` : `显示 ${filtered} / 共 ${total} 人`,
    columns: {
      email: '邮箱',
      name: '姓名',
      phone: '电话',
      locale: '语言',
      createdAt: '加入时间',
    },
    localeNames: {
      en: '英语',
      zh: '简体中文',
      'zh-TW': '繁體中文',
      es: '西班牙语',
      fr: '法语',
      ja: '日语',
      ko: '韩语',
      de: '德语',
      ru: '俄语',
    } as Record<string, string>,
  },
  en: {
    title: 'Waitlist',
    note: 'People who joined the waitlist from the Coming soon page.',
    searchPlaceholder: 'Search name, email or phone',
    searchLabel: 'Search waitlist name, email or phone',
    localeFilter: 'Filter by language',
    allLocales: 'All languages',
    refresh: 'Refresh',
    refreshing: 'Refreshing',
    loading: 'Loading waitlist…',
    emptyTitle: 'No waitlist entries yet',
    emptyNote: 'They will appear here after customers click Join the waitlist.',
    noMatchTitle: 'No matching entries',
    noMatchNote: 'Try a different search term or language filter.',
    error: 'Unable to load the waitlist. Please try again.',
    count: (filtered: number, total: number) =>
      filtered === total
        ? `${total} ${total === 1 ? 'person' : 'people'}`
        : `Showing ${filtered} of ${total}`,
    columns: {
      email: 'Email',
      name: 'Name',
      phone: 'Phone',
      locale: 'Language',
      createdAt: 'Joined at',
    },
    localeNames: {
      en: 'English',
      zh: 'Chinese (Simplified)',
      'zh-TW': 'Chinese (Traditional)',
      es: 'Spanish',
      fr: 'French',
      ja: 'Japanese',
      ko: 'Korean',
      de: 'German',
      ru: 'Russian',
    } as Record<string, string>,
  },
}

function formatJoinedAt(value: string, locale: Props['locale']) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return formatEasternDateTime(value, locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function WaitlistManager({ locale }: Props) {
  const t = labels[locale]
  const [entries, setEntries] = useState<WaitlistEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [query, setQuery] = useState('')
  const [localeFilter, setLocaleFilter] = useState('all')

  const load = useCallback(async () => {
    if (!supabase) {
      setLoading(false)
      setError(true)
      return
    }

    setLoading(true)
    setError(false)
    try {
      const { data, error: rpcError } = await supabase.rpc(
        'admin_list_waitlist_entries',
      )
      if (rpcError) throw rpcError

      const rows = Array.isArray(data) ? (data as Partial<WaitlistEntry>[]) : []
      setEntries(
        rows
          .filter((row): row is Partial<WaitlistEntry> & { email: string } =>
            typeof row?.email === 'string' && row.email.trim().length > 0,
          )
          .map((row) => ({
            email: row.email,
            full_name: typeof row.full_name === 'string' ? row.full_name : '',
            phone: typeof row.phone === 'string' ? row.phone : '',
            locale: typeof row.locale === 'string' ? row.locale : '',
            created_at: typeof row.created_at === 'string' ? row.created_at : '',
          })),
      )
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const localeOptions = useMemo(() => {
    const present = new Set(
      entries.map((entry) => entry.locale).filter(Boolean),
    )
    const known = knownLocales.filter((code) => present.has(code))
    const extra = [...present]
      .filter((code) => !(knownLocales as readonly string[]).includes(code))
      .sort()
    return [...known, ...extra]
  }, [entries])

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (localeFilter !== 'all' && entry.locale !== localeFilter) return false
      if (!needle) return true
      return [entry.email, entry.full_name, entry.phone].some((value) =>
        value.toLowerCase().includes(needle),
      )
    })
  }, [entries, localeFilter, query])

  const formatLocale = (value: string) => {
    if (!value) return '—'
    const name = t.localeNames[value]
    return name ? `${name} (${value})` : value
  }

  return (
    <section className="admin-panel waitlist-manager">
      <header className="admin-panel__header waitlist-manager__header">
        <div className="admin-panel__title">
          <Mail size={21} aria-hidden="true" />
          <div>
            <h2>{t.title}</h2>
            <p>{t.note}</p>
          </div>
        </div>
        <button
          className="admin-toolbar__refresh"
          type="button"
          onClick={() => void load()}
          disabled={loading}
          aria-label={loading ? t.refreshing : t.refresh}
          title={loading ? t.refreshing : t.refresh}
        >
          <RefreshCw size={15} className={loading ? 'is-spinning' : ''} />
        </button>
      </header>

      <div className="waitlist-manager__body">
        <div className="waitlist-manager__toolbar">
        <label className="admin-search">
          <Search size={17} />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t.searchPlaceholder}
            aria-label={t.searchLabel}
          />
        </label>
        <div className="admin-filters">
          <select
            value={localeFilter}
            onChange={(event) => setLocaleFilter(event.target.value)}
            aria-label={t.localeFilter}
          >
            <option value="all">{t.allLocales}</option>
            {localeOptions.map((code) => (
              <option key={code} value={code}>
                {formatLocale(code)}
              </option>
            ))}
          </select>
        </div>
        <span className="waitlist-manager__count">
          {t.count(visible.length, entries.length)}
        </span>
      </div>

      {error && (
        <p className="admin-error waitlist-manager__error" role="alert">
          {t.error}
        </p>
      )}

      {loading && entries.length === 0 ? (
        <p className="waitlist-manager__state">{t.loading}</p>
      ) : error && entries.length === 0 ? null : visible.length === 0 ? (
        <div className="admin-empty">
          <Mail />
          <h2>{entries.length === 0 ? t.emptyTitle : t.noMatchTitle}</h2>
          <p>{entries.length === 0 ? t.emptyNote : t.noMatchNote}</p>
        </div>
      ) : (
        <div className="admin-table-wrap waitlist-manager__table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>{t.columns.email}</th>
                <th>{t.columns.name}</th>
                <th>{t.columns.phone}</th>
                <th>{t.columns.locale}</th>
                <th>{t.columns.createdAt}</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((entry) => (
                <tr key={entry.email}>
                  <td data-label={t.columns.email}>
                    <strong className="waitlist-manager__email">
                      {entry.email}
                    </strong>
                  </td>
                  <td data-label={t.columns.name}>
                    {entry.full_name || '—'}
                  </td>
                  <td data-label={t.columns.phone}>
                    <span className="waitlist-manager__phone">
                      {entry.phone || '—'}
                    </span>
                  </td>
                  <td data-label={t.columns.locale}>
                    {formatLocale(entry.locale)}
                  </td>
                  <td
                    data-label={t.columns.createdAt}
                    className="admin-table__appointment-time"
                  >
                    {formatJoinedAt(entry.created_at, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      </div>
    </section>
  )
}
