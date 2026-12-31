import { useEffect, useRef, useState } from 'react'
import { ArrowDown, Asterisk, Droplets, Flower2, MapPin, Play, ScanFace, Wind, X } from 'lucide-react'
import { images, storeAddress, storeAddressMapUrl } from '../content'
import { useWaitlist } from '../contexts/waitlist'
import { isComingSoon } from '../lib/comingSoon'
import { copy } from '../localizedContent'
import { useSiteStore } from '../store/useSiteStore'
import { waitlistCopy } from '../waitlistCopy'

const valueIcons = [Flower2, ScanFace, Wind, Droplets]

const homepageVideos = [
  {
    preview: '/videos/toudaotang-2026-2.mp4',
    hq: '/videos/toudaotang-2026-2-hq.mp4',
    poster: '/images/toudaotang-poster-2.jpg',
    label: 'Play 2026 TouDaoTang brand film part 2 in fullscreen with sound',
  },
  {
    preview: '/videos/toudaotang-2026.mp4',
    hq: '/videos/toudaotang-2026-hq.mp4',
    poster: '/images/toudaotang-poster.jpg',
    label: 'Play 2026 TouDaoTang brand film in fullscreen with sound',
  },
]

export function Hero() {
  const locale = useSiteStore((state) => state.locale)
  const t = copy[locale].hero
  const comingSoon = isComingSoon()
  const { busy: waitlistBusy, startWaitlist } = useWaitlist()
  const waitlist = waitlistCopy[locale]
  const [activeVideo, setActiveVideo] = useState<number | null>(null)
  const activeHomepageVideo = activeVideo === null ? null : homepageVideos[activeVideo]
  const videoModalRef = useRef<HTMLDivElement>(null)
  const videoPlayerRef = useRef<HTMLVideoElement>(null)

  const closeVideo = () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    setActiveVideo(null)
  }

  const openVideo = (index: number) => {
    setActiveVideo(index)
    const modal = videoModalRef.current
    if (modal && typeof modal.requestFullscreen === 'function') {
      void modal.requestFullscreen().catch(() => {})
    }
  }

  useEffect(() => {
    if (activeVideo === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeVideo()
    }
    const onFullscreenChange = () => {
      if (!document.fullscreenElement) setActiveVideo(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFullscreenChange)
    document.body.classList.add('about-video-open')
    const player = videoPlayerRef.current
    if (player) void player.play().catch(() => {})
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFullscreenChange)
      document.body.classList.remove('about-video-open')
    }
  }, [activeVideo])

  return (
    <section className="hero" id="home" aria-labelledby="hero-title">
      <img className="hero__image" src={images.storefront} alt={t.eyebrow} />
      <div className="hero__veil" />
      <div className="hero__content">
        <div className="hero__eyebrow reveal-up">
          <Asterisk size={13} />
          {t.eyebrow}
        </div>
        <h1 id="hero-title" className="reveal-up delay-1">
          {/* 唯一 H1，带上地域限定，便于 AI/搜索判断「哪家店」，视觉上不占位 */}
          <span className="sr-only">Head Spa in Waltham, MA — </span>
          <span>{t.title}</span>
          <em>{t.italic}</em>
        </h1>
        <p className="hero__description reveal-up delay-2">{t.description}</p>
        {comingSoon ? (
          <div className="hero__coming-soon-block reveal-up delay-3">
            <p className="hero__coming-soon">Coming soon</p>
            <button
              className="button button--gold hero__waitlist-button"
              type="button"
              disabled={waitlistBusy}
              onClick={startWaitlist}
            >
              {waitlistBusy ? waitlist.adding : waitlist.button}
            </button>
          </div>
        ) : (
          <div className="hero__actions reveal-up delay-3">
            <a
              className="button button--gold"
              href="#booking"
              onClick={() => window.dispatchEvent(new Event('ora:open-booking'))}
            >
              {copy[locale].book}
            </a>
            <a className="text-link text-link--light" href="#services">
              {t.explore}
              <ArrowDown size={16} />
            </a>
          </div>
        )}
        <a
          className="hero__address reveal-up delay-3"
          href={storeAddressMapUrl}
          target="_blank"
          rel="noreferrer noopener"
        >
          <MapPin size={14} aria-hidden="true" />
          {storeAddress}
        </a>
      </div>
      <div className="hero__side-note">{t.note}</div>
      {comingSoon && (
        <>
          <div className="hero__videos" role="group" aria-label="2026 TouDaoTang brand films">
            {homepageVideos.map((video, index) => (
              <button
                key={video.preview}
                type="button"
                className="hero__video"
                onClick={() => openVideo(index)}
                aria-label={video.label}
              >
                <video
                  src={video.preview}
                  poster={video.poster}
                  autoPlay
                  muted
                  loop
                  playsInline
                  preload="metadata"
                  aria-hidden="true"
                />
                <span className="hero__video-play">
                  <Play size={22} fill="currentColor" />
                </span>
              </button>
            ))}
          </div>
          <div
            ref={videoModalRef}
            className={`about-video-modal ${activeVideo !== null ? 'is-open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-label="2026 TouDaoTang brand film"
            aria-hidden={activeVideo === null}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeVideo()
            }}
          >
            <button
              type="button"
              className="about-video-modal__close"
              onClick={closeVideo}
              aria-label="Close video"
            >
              <X size={22} />
            </button>
            {activeHomepageVideo && (
              <video
                key={activeHomepageVideo.hq}
                ref={videoPlayerRef}
                className="about-video-modal__player"
                src={activeHomepageVideo.hq}
                poster={activeHomepageVideo.poster}
                controls
                autoPlay
                playsInline
                onClick={(event) => event.stopPropagation()}
              />
            )}
          </div>
        </>
      )}
    </section>
  )
}

export function Philosophy() {
  const locale = useSiteStore((state) => state.locale)
  const t = copy[locale].philosophy

  return (
    <section className="philosophy section-shell" id="philosophy">
      <div className="botanical-orbit botanical-orbit--one" aria-hidden="true" />
      <div className="section-index">01</div>
      <div className="philosophy__intro observe-reveal">
        <p className="eyebrow">{t.eyebrow}</p>
        <h2>{t.title}</h2>
      </div>
      <div className="philosophy__body observe-reveal">
        <p>{t.body}</p>
        <div className="philosophy__mark">
          <Flower2 strokeWidth={1} />
          <span>ORA</span>
        </div>
      </div>
      <div className="value-grid">
        {t.values.map((value, index) => {
          const Icon = valueIcons[index]
          return (
            <article className="value-card" key={index}>
              <div className="value-card__top">
                <Icon size={26} strokeWidth={1.2} />
                <span>0{index + 1}</span>
              </div>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </article>
          )
        })}
      </div>
    </section>
  )
}
