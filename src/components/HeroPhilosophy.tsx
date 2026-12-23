import { ArrowDown, Asterisk, Droplets, Flower2, MapPin, ScanFace, Wind } from 'lucide-react'
import { images, storeAddress, storeAddressMapUrl } from '../content'
import { useWaitlist } from '../contexts/waitlist'
import { isComingSoon } from '../lib/comingSoon'
import { copy } from '../localizedContent'
import { useSiteStore } from '../store/useSiteStore'
import { waitlistCopy } from '../waitlistCopy'

const valueIcons = [Flower2, ScanFace, Wind, Droplets]

export function Hero() {
  const locale = useSiteStore((state) => state.locale)
  const t = copy[locale].hero
  const comingSoon = isComingSoon()
  const { busy: waitlistBusy, startWaitlist } = useWaitlist()
  const waitlist = waitlistCopy[locale]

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
            <div className="hero__waitlist-row">
              <button
                className="button button--gold hero__waitlist-button"
                type="button"
                disabled={waitlistBusy}
                onClick={startWaitlist}
              >
                {waitlistBusy ? waitlist.adding : waitlist.button}
              </button>
              <p className="hero__waitlist-note">{waitlist.buttonNote}</p>
            </div>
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
