import { useEffect, useState } from 'react'
import { BarChart3, RefreshCw } from 'lucide-react'
import { supabase } from '../../lib/supabase'

type Props = {
  locale: 'zh' | 'en'
}

type ShareItem = {
  key: string
  views: number
  visitors: number
}

type DailyPoint = {
  date: string
  views: number
  visitors: number
  sessions: number
}

type HourPoint = {
  hour: number
  views: number
}

type PageRow = {
  path: string
  views: number
  visitors: number
  avg_duration_seconds: number
  avg_scroll_depth: number
  total_duration_seconds: number
}

type Summary = {
  pageviews: number
  unique_visitors: number
  sessions: number
  new_visitors: number
  returning_visitors: number
  bounce_rate: number
  avg_page_duration_seconds: number
  avg_session_duration_seconds: number
  pages_per_session: number
  active_now: number
}

type AnalyticsData = {
  days: number
  summary: Summary
  devices: ShareItem[]
  browsers: ShareItem[]
  os: ShareItem[]
  locales: ShareItem[]
  sources: ShareItem[]
  daily: DailyPoint[]
  hours: HourPoint[]
  pages: PageRow[]
}

const labels = {
  zh: {
    title: '网站统计',
    note: '隐私友好统计：不记录 IP、完整 User-Agent 或个人信息，用于了解访客设备、页面浏览与停留情况。',
    rangeLabel: '统计周期',
    range: (days: number) => `近 ${days} 天`,
    refresh: '刷新',
    refreshing: '刷新中',
    loading: '正在加载访问统计…',
    error: '访问统计加载失败，请重试。',
    emptyNote: '所选周期内还没有访问数据。访客访问网站后，这里会开始显示统计。',
    noData: '暂无数据',
    trendTitle: '每日访问趋势',
    legendViews: '浏览量',
    legendVisitors: '独立访客',
    devicesTitle: '设备分布',
    devicesNote: '按页面浏览量统计',
    browsersTitle: '浏览器分布',
    osTitle: '操作系统',
    localesTitle: '语言版本',
    sourcesTitle: '流量来源',
    hoursTitle: '访问时段分布（美东时间）',
    hoursNote: '按页面浏览发生的美东时间小时统计',
    pagesTitle: '热门页面',
    pagesNote: '按浏览量排序，最多显示 25 个页面。',
    columns: {
      page: '页面',
      views: '浏览量',
      visitors: '独立访客',
      avgTime: '平均停留',
      avgScroll: '平均滚动深度',
    },
    kpis: {
      pageviews: '页面浏览量',
      pageviewsHint: '统计周期内打开的页面总数',
      visitors: '独立访客',
      visitorsHint: (newCount: string, returning: string) =>
        `新访客 ${newCount} · 回访 ${returning}`,
      sessions: '访问会话',
      sessionsHint: (pages: string) => `平均每次会话浏览 ${pages} 页`,
      avgDuration: '平均页面停留',
      durationHint: (sessionDuration: string) => `会话平均 ${sessionDuration}`,
      bounceRate: '跳出率',
      bounceHint: '只看了一个页面的会话占比',
      activeNow: '实时在线',
      activeHint: '最近 5 分钟有活动的访客',
    },
    direct: '直接访问',
    deviceNames: {
      desktop: '桌面端',
      mobile: '手机端',
      tablet: '平板',
    } as Record<string, string>,
    browserNames: {
      chrome: 'Chrome',
      safari: 'Safari',
      edge: 'Edge',
      firefox: 'Firefox',
      samsung: 'Samsung Internet',
      opera: 'Opera',
      other: '其他',
    } as Record<string, string>,
    osNames: {
      windows: 'Windows',
      macos: 'macOS',
      ios: 'iOS',
      android: 'Android',
      linux: 'Linux',
      chromeos: 'ChromeOS',
      other: '其他',
    } as Record<string, string>,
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
    pageNames: {
      '/': '首页',
      '/about': '关于我们',
      '/about-lite': '关于我们（简版）',
      '/gift-cards': '礼品卡',
      '/membership': '年度会员',
      '/forum': '顾客问答',
      '/forum-lite': '顾客问答（简版）',
      '/account': '我的 ORA',
      '/account-lite': '我的 ORA（简版）',
      '/providers/:id': '技师主页',
    } as Record<string, string>,
  },
  en: {
    title: 'Site Analytics',
    note: 'Privacy-friendly analytics: no IP addresses, full user agents or personal data are stored. Understand visitor devices, page views and time on page.',
    rangeLabel: 'Date range',
    range: (days: number) => `Last ${days} days`,
    refresh: 'Refresh',
    refreshing: 'Refreshing',
    loading: 'Loading site analytics…',
    error: 'Unable to load site analytics. Please try again.',
    emptyNote: 'No visits in this period yet. Data will appear once visitors open the site.',
    noData: 'No data yet',
    trendTitle: 'Daily traffic',
    legendViews: 'Page views',
    legendVisitors: 'Unique visitors',
    devicesTitle: 'Device type',
    devicesNote: 'Share of page views',
    browsersTitle: 'Browsers',
    osTitle: 'Operating systems',
    localesTitle: 'Languages',
    sourcesTitle: 'Traffic sources',
    hoursTitle: 'Visits by hour (Eastern Time)',
    hoursNote: 'Page views grouped by Eastern Time hour',
    pagesTitle: 'Top pages',
    pagesNote: 'Sorted by page views, up to 25 pages.',
    columns: {
      page: 'Page',
      views: 'Views',
      visitors: 'Visitors',
      avgTime: 'Avg. time',
      avgScroll: 'Avg. scroll',
    },
    kpis: {
      pageviews: 'Page views',
      pageviewsHint: 'Total pages opened in this period',
      visitors: 'Unique visitors',
      visitorsHint: (newCount: string, returning: string) =>
        `New ${newCount} · Returning ${returning}`,
      sessions: 'Sessions',
      sessionsHint: (pages: string) => `${pages} pages per session on average`,
      avgDuration: 'Avg. time on page',
      durationHint: (sessionDuration: string) => `Avg. session ${sessionDuration}`,
      bounceRate: 'Bounce rate',
      bounceHint: 'Sessions with only one page view',
      activeNow: 'Online now',
      activeHint: 'Visitors active in the last 5 minutes',
    },
    direct: 'Direct',
    deviceNames: {
      desktop: 'Desktop',
      mobile: 'Mobile',
      tablet: 'Tablet',
    } as Record<string, string>,
    browserNames: {
      chrome: 'Chrome',
      safari: 'Safari',
      edge: 'Edge',
      firefox: 'Firefox',
      samsung: 'Samsung Internet',
      opera: 'Opera',
      other: 'Other',
    } as Record<string, string>,
    osNames: {
      windows: 'Windows',
      macos: 'macOS',
      ios: 'iOS',
      android: 'Android',
      linux: 'Linux',
      chromeos: 'ChromeOS',
      other: 'Other',
    } as Record<string, string>,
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
    pageNames: {
      '/': 'Home',
      '/about': 'About us',
      '/about-lite': 'About us (lite)',
      '/gift-cards': 'Gift cards',
      '/membership': 'Annual membership',
      '/forum': 'Customer Q&A',
      '/forum-lite': 'Customer Q&A (lite)',
      '/account': 'My ORA',
      '/account-lite': 'My ORA (lite)',
      '/providers/:id': 'Provider profile',
    } as Record<string, string>,
  },
}

const rangeOptions = [7, 30, 90] as const

function formatNumber(value: number, locale: Props['locale']) {
  return Math.max(0, Number(value) || 0).toLocaleString(
    locale === 'zh' ? 'zh-CN' : 'en-US',
  )
}

function formatPercent(value: number) {
  return `${(Math.max(0, Number(value) || 0)).toFixed(1)}%`
}

function formatDuration(seconds: number, locale: Props['locale']) {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  if (total < 60) return locale === 'zh' ? `${total} 秒` : `${total}s`
  const minutes = Math.floor(total / 60)
  const remainder = total % 60
  if (minutes < 60) {
    return locale === 'zh'
      ? `${minutes} 分 ${remainder} 秒`
      : `${minutes}m ${remainder}s`
  }
  const hours = Math.floor(minutes / 60)
  const restMinutes = minutes % 60
  return locale === 'zh'
    ? `${hours} 小时 ${restMinutes} 分`
    : `${hours}h ${restMinutes}m`
}

function dayLabel(date: string) {
  return date.slice(5).replace('-', '/')
}

function ShareList({
  items,
  total,
  labelFor,
  emptyLabel,
  formatViews,
}: {
  items: ShareItem[]
  total: number
  labelFor: (key: string) => string
  emptyLabel: string
  formatViews: (views: number, visitors: number) => string
}) {
  if (!items.length) return <p className="analytics-empty">{emptyLabel}</p>
  const safeTotal =
    total > 0 ? total : items.reduce((sum, item) => sum + item.views, 0)

  return (
    <ul className="analytics-share">
      {items.map((item) => {
        const percent =
          safeTotal > 0 ? (item.views / safeTotal) * 100 : 0
        return (
          <li key={item.key}>
            <div className="analytics-share__row">
              <strong>{labelFor(item.key)}</strong>
              <span>{formatViews(item.views, item.visitors)}</span>
            </div>
            <div className="analytics-share__track">
              <span
                className="analytics-share__fill"
                style={{
                  width: `${Math.min(100, Math.max(percent, item.views > 0 ? 1.5 : 0))}%`,
                }}
              />
            </div>
            <small className="analytics-share__percent">
              {formatPercent(percent)}
            </small>
          </li>
        )
      })}
    </ul>
  )
}

function TrendChart({
  points,
  viewsLabel,
  visitorsLabel,
  ariaLabel,
}: {
  points: DailyPoint[]
  viewsLabel: string
  visitorsLabel: string
  ariaLabel: string
}) {
  if (!points.length) return null
  const width = 760
  const height = 240
  const padding = { top: 18, right: 14, bottom: 30, left: 42 }
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom
  const maxValue = Math.max(
    1,
    ...points.map((point) => Math.max(point.views, point.visitors)),
  )
  const step = plotWidth / points.length
  const barWidth = Math.max(2, Math.min(22, step * 0.58))
  const yFor = (value: number) =>
    padding.top + plotHeight - (value / maxValue) * plotHeight
  const labelEvery = Math.max(1, Math.ceil(points.length / 6))
  const visitorsPoints = points
    .map((point, index) => {
      const x = padding.left + index * step + step / 2
      return `${x.toFixed(1)},${yFor(point.visitors).toFixed(1)}`
    })
    .join(' ')

  return (
    <div className="analytics-chart-scroll">
      <svg
        className="analytics-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={ariaLabel}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = padding.top + plotHeight * ratio
          const value = Math.round(maxValue * (1 - ratio))
          return (
            <g key={ratio}>
              <line
                className="analytics-chart__grid"
                x1={padding.left}
                x2={width - padding.right}
                y1={y}
                y2={y}
              />
              <text
                className="analytics-chart__axis"
                x={padding.left - 8}
                y={y + 3}
                textAnchor="end"
              >
                {value}
              </text>
            </g>
          )
        })}
        {points.map((point, index) => {
          const x =
            padding.left + index * step + (step - barWidth) / 2
          const y = yFor(point.views)
          const barHeight = Math.max(0, padding.top + plotHeight - y)
          return (
            <rect
              key={point.date}
              className="analytics-chart__bar"
              x={x}
              y={y}
              width={barWidth}
              height={barHeight}
              rx={barWidth > 4 ? 2 : 0}
            >
              <title>{`${point.date} · ${point.views} ${viewsLabel} · ${point.visitors} ${visitorsLabel}`}</title>
            </rect>
          )
        })}
        <polyline
          className="analytics-chart__line"
          points={visitorsPoints}
          vectorEffect="non-scaling-stroke"
        />
        {points.length <= 45 &&
          points.map((point, index) => (
            <circle
              key={`dot-${point.date}`}
              className="analytics-chart__dot"
              cx={padding.left + index * step + step / 2}
              cy={yFor(point.visitors)}
              r={2.1}
            />
          ))}
        {points.map((point, index) => {
          if (index % labelEvery !== 0 && index !== points.length - 1) {
            return null
          }
          return (
            <text
              key={`label-${point.date}`}
              className="analytics-chart__axis"
              x={padding.left + index * step + step / 2}
              y={height - 9}
              textAnchor="middle"
            >
              {dayLabel(point.date)}
            </text>
          )
        })}
      </svg>
    </div>
  )
}

function HourlyChart({
  points,
  ariaLabel,
  unitLabel,
}: {
  points: HourPoint[]
  ariaLabel: string
  unitLabel: string
}) {
  const maxValue = Math.max(1, ...points.map((point) => point.views))
  return (
    <div className="analytics-hours" role="img" aria-label={ariaLabel}>
      {points.map((point) => {
        const height =
          point.views > 0
            ? Math.max(4, (point.views / maxValue) * 100)
            : 2
        return (
          <div
            className="analytics-hours__item"
            key={point.hour}
            title={`${String(point.hour).padStart(2, '0')}:00 · ${point.views} ${unitLabel}`}
          >
            <div className="analytics-hours__bar-wrap">
              <span
                className={`analytics-hours__bar${point.views > 0 ? '' : ' is-empty'}`}
                style={{ height: `${height}%` }}
              />
            </div>
            <small className="analytics-hours__label">
              {point.hour % 3 === 0
                ? String(point.hour).padStart(2, '0')
                : ''}
            </small>
          </div>
        )
      })}
    </div>
  )
}

export function AnalyticsDashboard({ locale }: Props) {
  const t = labels[locale]
  const [days, setDays] = useState<number>(30)
  const [reloadKey, setReloadKey] = useState(0)
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true

    async function load() {
      if (!supabase) {
        if (active) {
          setError(true)
          setLoading(false)
        }
        return
      }
      setLoading(true)
      setError(false)
      try {
        const { data: payload, error: rpcError } = await supabase.rpc(
          'admin_get_site_analytics',
          { p_days: days },
        )
        if (!active) return
        if (rpcError || !payload || typeof payload !== 'object') {
          setError(true)
          return
        }
        setData(payload as AnalyticsData)
      } catch {
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [days, reloadKey])

  const formatViews = (views: number, visitors: number) =>
    locale === 'zh'
      ? `${formatNumber(views, locale)} 次 · ${formatNumber(visitors, locale)} 位访客`
      : `${formatNumber(views, locale)} views · ${formatNumber(visitors, locale)} visitors`

  const labelForDevice = (key: string) => t.deviceNames[key] ?? key
  const labelForBrowser = (key: string) => t.browserNames[key] ?? key
  const labelForOs = (key: string) => t.osNames[key] ?? key
  const labelForLocale = (key: string) => {
    const name = t.localeNames[key]
    return name ? `${name} (${key})` : key
  }
  const labelForSource = (key: string) =>
    key === 'direct' ? t.direct : key
  const labelForPage = (path: string) => t.pageNames[path] ?? path

  const summary = data?.summary
  const daily = data?.daily ?? []
  const hours = data?.hours ?? []
  const pages = data?.pages ?? []
  const devices = data?.devices ?? []
  const browsers = data?.browsers ?? []
  const osList = data?.os ?? []
  const locales = data?.locales ?? []
  const sources = data?.sources ?? []

  return (
    <section className="admin-panel analytics-dashboard">
      <header className="admin-panel__header analytics-dashboard__header">
        <div className="admin-panel__title">
          <BarChart3 size={21} aria-hidden="true" />
          <div>
            <h2>{t.title}</h2>
            <p>{t.note}</p>
          </div>
        </div>
        <div className="analytics-dashboard__controls">
          <div
            className="analytics-range"
            role="group"
            aria-label={t.rangeLabel}
          >
            {rangeOptions.map((option) => (
              <button
                key={option}
                type="button"
                className={days === option ? 'is-active' : ''}
                onClick={() => setDays(option)}
                aria-pressed={days === option}
              >
                {t.range(option)}
              </button>
            ))}
          </div>
          <button
            className="admin-toolbar__refresh"
            type="button"
            onClick={() => setReloadKey((current) => current + 1)}
            disabled={loading}
            aria-label={loading ? t.refreshing : t.refresh}
            title={loading ? t.refreshing : t.refresh}
          >
            <RefreshCw size={15} className={loading ? 'is-spinning' : ''} />
          </button>
        </div>
      </header>

      <div className="analytics-dashboard__body">
      {error && (
        <p className="admin-error analytics-dashboard__error" role="alert">
          {t.error}
        </p>
      )}

      {loading && !data ? (
        <p className="analytics-dashboard__state">{t.loading}</p>
      ) : !data || !summary ? null : (
        <>
          {summary.pageviews === 0 && (
            <p className="analytics-empty-note">{t.emptyNote}</p>
          )}

          <div className="analytics-kpis">
            <article className="analytics-kpi">
              <span className="analytics-kpi__label">{t.kpis.pageviews}</span>
              <strong className="analytics-kpi__value">
                {formatNumber(summary.pageviews, locale)}
              </strong>
              <span className="analytics-kpi__hint">{t.kpis.pageviewsHint}</span>
            </article>
            <article className="analytics-kpi">
              <span className="analytics-kpi__label">{t.kpis.visitors}</span>
              <strong className="analytics-kpi__value">
                {formatNumber(summary.unique_visitors, locale)}
              </strong>
              <span className="analytics-kpi__hint">
                {t.kpis.visitorsHint(
                  formatNumber(summary.new_visitors, locale),
                  formatNumber(summary.returning_visitors, locale),
                )}
              </span>
            </article>
            <article className="analytics-kpi">
              <span className="analytics-kpi__label">{t.kpis.sessions}</span>
              <strong className="analytics-kpi__value">
                {formatNumber(summary.sessions, locale)}
              </strong>
              <span className="analytics-kpi__hint">
                {t.kpis.sessionsHint(
                  Number(summary.pages_per_session || 0).toLocaleString(
                    locale === 'zh' ? 'zh-CN' : 'en-US',
                    { maximumFractionDigits: 2 },
                  ),
                )}
              </span>
            </article>
            <article className="analytics-kpi">
              <span className="analytics-kpi__label">{t.kpis.avgDuration}</span>
              <strong className="analytics-kpi__value">
                {formatDuration(summary.avg_page_duration_seconds, locale)}
              </strong>
              <span className="analytics-kpi__hint">
                {t.kpis.durationHint(
                  formatDuration(summary.avg_session_duration_seconds, locale),
                )}
              </span>
            </article>
            <article className="analytics-kpi">
              <span className="analytics-kpi__label">{t.kpis.bounceRate}</span>
              <strong className="analytics-kpi__value">
                {formatPercent(summary.bounce_rate)}
              </strong>
              <span className="analytics-kpi__hint">{t.kpis.bounceHint}</span>
            </article>
            <article className="analytics-kpi is-live">
              <span className="analytics-kpi__label">{t.kpis.activeNow}</span>
              <strong className="analytics-kpi__value">
                {formatNumber(summary.active_now, locale)}
              </strong>
              <span className="analytics-kpi__hint">{t.kpis.activeHint}</span>
            </article>
          </div>

          <div className="analytics-grid analytics-grid--trend">
            <section className="analytics-card">
              <div className="analytics-card__head">
                <h3>{t.trendTitle}</h3>
                <div className="analytics-card__legend">
                  <span>
                    <i className="analytics-legend-dot is-views" />
                    {t.legendViews}
                  </span>
                  <span>
                    <i className="analytics-legend-dot is-visitors" />
                    {t.legendVisitors}
                  </span>
                </div>
              </div>
              <TrendChart
                points={daily}
                viewsLabel={t.legendViews}
                visitorsLabel={t.legendVisitors}
                ariaLabel={t.trendTitle}
              />
            </section>

            <section className="analytics-card">
              <div className="analytics-card__head">
                <h3>{t.devicesTitle}</h3>
                <span className="analytics-card__note">{t.devicesNote}</span>
              </div>
              <ShareList
                items={devices}
                total={summary.pageviews}
                labelFor={labelForDevice}
                emptyLabel={t.noData}
                formatViews={formatViews}
              />
            </section>
          </div>

          <div className="analytics-grid analytics-grid--three">
            <section className="analytics-card">
              <div className="analytics-card__head">
                <h3>{t.browsersTitle}</h3>
              </div>
              <ShareList
                items={browsers}
                total={summary.pageviews}
                labelFor={labelForBrowser}
                emptyLabel={t.noData}
                formatViews={formatViews}
              />
            </section>
            <section className="analytics-card">
              <div className="analytics-card__head">
                <h3>{t.osTitle}</h3>
              </div>
              <ShareList
                items={osList}
                total={summary.pageviews}
                labelFor={labelForOs}
                emptyLabel={t.noData}
                formatViews={formatViews}
              />
            </section>
            <section className="analytics-card">
              <div className="analytics-card__head">
                <h3>{t.localesTitle}</h3>
              </div>
              <ShareList
                items={locales}
                total={summary.pageviews}
                labelFor={labelForLocale}
                emptyLabel={t.noData}
                formatViews={formatViews}
              />
            </section>
          </div>

          <div className="analytics-grid analytics-grid--two">
            <section className="analytics-card">
              <div className="analytics-card__head">
                <div>
                  <h3>{t.hoursTitle}</h3>
                  <span className="analytics-card__note">{t.hoursNote}</span>
                </div>
              </div>
              <HourlyChart
                points={hours}
                ariaLabel={t.hoursTitle}
                unitLabel={t.legendViews}
              />
            </section>
            <section className="analytics-card">
              <div className="analytics-card__head">
                <h3>{t.sourcesTitle}</h3>
              </div>
              <ShareList
                items={sources}
                total={summary.pageviews}
                labelFor={labelForSource}
                emptyLabel={t.noData}
                formatViews={formatViews}
              />
            </section>
          </div>

          <section className="analytics-card analytics-pages">
            <div className="analytics-card__head">
              <div>
                <h3>{t.pagesTitle}</h3>
                <span className="analytics-card__note">{t.pagesNote}</span>
              </div>
            </div>
            {pages.length === 0 ? (
              <p className="analytics-empty">{t.noData}</p>
            ) : (
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>{t.columns.page}</th>
                      <th>{t.columns.views}</th>
                      <th>{t.columns.visitors}</th>
                      <th>{t.columns.avgTime}</th>
                      <th>{t.columns.avgScroll}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pages.map((page) => (
                      <tr key={page.path}>
                        <td data-label={t.columns.page}>
                          <span className="analytics-page-name">
                            <strong>{labelForPage(page.path)}</strong>
                            <small>{page.path}</small>
                          </span>
                        </td>
                        <td
                          data-label={t.columns.views}
                          className="analytics-number"
                        >
                          {formatNumber(page.views, locale)}
                        </td>
                        <td
                          data-label={t.columns.visitors}
                          className="analytics-number"
                        >
                          {formatNumber(page.visitors, locale)}
                        </td>
                        <td
                          data-label={t.columns.avgTime}
                          className="analytics-number"
                        >
                          {formatDuration(page.avg_duration_seconds, locale)}
                        </td>
                        <td
                          data-label={t.columns.avgScroll}
                          className="analytics-number"
                        >
                          {Math.round(Number(page.avg_scroll_depth) || 0)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
      </div>
    </section>
  )
}
