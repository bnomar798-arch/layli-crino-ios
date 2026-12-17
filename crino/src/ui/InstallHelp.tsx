import { useEffect, useRef, useState } from 'react'
import { localeLabel, useI18n } from '../i18n'
import { isNativeApp } from '../native'
import { Button } from './kit'
import { Icon } from './Icon'

type VideoLang = 'ar' | 'fr' | 'en'

const VIDEO_LANGS: VideoLang[] = ['ar', 'fr', 'en']
const LANG_KEY = 'crino-video-lang'
const SNOOZE_KEY = 'crino-install-snooze'
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000

export function isInstalled() {
  if (typeof window === 'undefined') return false
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

function isVideoLang(value: unknown): value is VideoLang {
  return value === 'ar' || value === 'fr' || value === 'en'
}

// Ù„ØºØ© Ø§Ù„ÙÙŠØ¯ÙŠÙˆ: Ø§Ø®ØªÙŠØ§Ø± Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…ØŒ Ø«Ù… Ù„ØºØ© Ø§Ù„Ø¬Ù‡Ø§Ø²ØŒ Ø«Ù… Ù„ØºØ© Ø§Ù„ØªØ·Ø¨ÙŠÙ‚ØŒ ÙˆØ£Ø®ÙŠØ±Ø§Ù‹ Ø§Ù„Ø¥Ù†Ø¬Ù„ÙŠØ²ÙŠØ©
function initialVideoLang(appLocale: string): VideoLang {
  try {
    const saved = localStorage.getItem(LANG_KEY)
    if (isVideoLang(saved)) return saved
  } catch {
    // Ø§Ù„Ù…ØªØµÙØ­ ÙƒÙŠÙ…Ù†Ø¹ Ø§Ù„ØªØ®Ø²ÙŠÙ†
  }
  const device = [navigator.language, ...(navigator.languages || [])]
  for (const raw of device) {
    const base = String(raw || '').toLowerCase().split('-')[0]
    if (isVideoLang(base)) return base
  }
  return isVideoLang(appLocale) ? appLocale : 'en'
}

function readSnooze() {
  try {
    const until = Number(localStorage.getItem(SNOOZE_KEY) || 0)
    return Number.isFinite(until) && Date.now() < until
  } catch {
    return false
  }
}

export function InstallHelp({ variant = 'card' }: { variant?: 'card' | 'inline' }) {
  const { locale, t } = useI18n()
  const [open, setOpen] = useState(false)
  const [installed, setInstalled] = useState(isInstalled)
  const [snoozed, setSnoozed] = useState(readSnooze)
  const [lang, setLang] = useState<VideoLang>(() => initialVideoLang(locale))
  const [failed, setFailed] = useState(false)
  const closeRef = useRef<HTMLButtonElement>(null)
  const openerRef = useRef<HTMLElement | null>(null)

  const openModal = () => {
    openerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setOpen(true)
  }

  const closeModal = () => {
    setOpen(false)
    // Ø±Ø¬Ù‘Ø¹ Ø§Ù„ØªØ±ÙƒÙŠØ² Ù„Ù„Ø²Ø± Ù„ÙŠ Ø­Ù„Ù‘ Ø§Ù„ÙÙŠØ¯ÙŠÙˆ (Ù…Ù‡Ù… Ù„Ù„ÙƒÙŠØ¨ÙˆØ±Ø¯ ÙˆÙ‚Ø§Ø±Ø¦ Ø§Ù„Ø´Ø§Ø´Ø©)
    window.setTimeout(() => openerRef.current?.focus(), 0)
  }

  useEffect(() => {
    const onInstalled = () => setInstalled(true)
    window.addEventListener('appinstalled', onInstalled)
    return () => window.removeEventListener('appinstalled', onInstalled)
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        window.setTimeout(() => openerRef.current?.focus(), 0)
      }
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', onKey)
    const timer = window.setTimeout(() => closeRef.current?.focus(), 30)
    return () => {
      document.body.style.overflow = previous
      document.removeEventListener('keydown', onKey)
      window.clearTimeout(timer)
    }
  }, [open])

  const chooseLang = (next: VideoLang) => {
    setLang(next)
    setFailed(false)
    try {
      localStorage.setItem(LANG_KEY, next)
    } catch {
      // Ø§Ù„Ù…ØªØµÙØ­ ÙƒÙŠÙ…Ù†Ø¹ Ø§Ù„ØªØ®Ø²ÙŠÙ†
    }
  }

  const snooze = () => {
    try {
      localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS))
    } catch {
      // Ø§Ù„Ù…ØªØµÙØ­ ÙƒÙŠÙ…Ù†Ø¹ Ø§Ù„ØªØ®Ø²ÙŠÙ†
    }
    setSnoozed(true)
  }

  const modal = open ? (
    <div className="iv-wrap" role="dialog" aria-modal="true" aria-labelledby="iv-title">
      <div className="iv-backdrop" onClick={closeModal} aria-hidden="true" />
      <div className="iv-card">
        <div className="iv-head">
          <div>
            <h3 id="iv-title">{t('install.videoTitle')}</h3>
            <p>{t('install.videoSub')}</p>
          </div>
          <button
            ref={closeRef}
            className="iv-close"
            onClick={closeModal}
            aria-label={t('install.close')}
            title={t('install.close')}
          >
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="iv-langs" role="group" aria-label={t('install.videoLang')}>
          {VIDEO_LANGS.map((code) => (
            <button
              key={code}
              className={lang === code ? 'active' : ''}
              onClick={() => chooseLang(code)}
              aria-pressed={lang === code}
            >
              {localeLabel(code)}
            </button>
          ))}
        </div>

        <div className="iv-player">
          <video
            key={lang}
            src={`/videos/install-${lang}.mp4`}
            poster={`/videos/install-${lang}.jpg`}
            controls
            playsInline
            preload="none"
            aria-label={t('install.videoTitle')}
            onError={() => setFailed(true)}
          />
        </div>
        {failed ? <p className="iv-fallback">{t('install.videoFallback')}</p> : null}

        <p className="iv-warn">
          <Icon name="bell" size={15} />
          <span>{t('install.videoWarn')}</span>
        </p>

        {isNativeApp() ? null : (
          <a className="btn btn-apk btn-full iv-apk" href="/crino-android-v1.0.2.apk" download>
            <Icon name="download" size={16} />
            {t('install.apk')}
          </a>
        )}
      </div>
    </div>
  ) : null

  if (variant === 'inline') {
    return (
      <>
        {installed ? (
          <p className="install-ok">
            <Icon name="check" size={15} /> {t('install.installed')}
          </p>
        ) : (
          <Button variant="soft" full icon="play" onClick={openModal}>
            {t('install.watch')}
          </Button>
        )}
        {modal}
      </>
    )
  }

  if (installed || snoozed) return null

  return (
    <>
      <div className="install-cta">
        <button className="install-cta-main" onClick={openModal}>
          <span className="install-cta-orb">
            <Icon name="download" size={20} />
          </span>
          <span className="install-cta-copy">
            <strong>{t('install.cta')}</strong>
            <small>{t('install.ctaWarn')}</small>
          </span>
          <span className="install-cta-arrow">
            <Icon name="play" size={13} />
          </span>
        </button>
        <button
          className="install-cta-x"
          onClick={snooze}
          aria-label={t('install.snooze')}
          title={t('install.snooze')}
        >
          <Icon name="x" size={12} />
        </button>
      </div>
      {modal}
    </>
  )
}

