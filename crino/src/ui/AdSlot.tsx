import { useEffect, useRef, useState } from 'react'
import { useT } from '../i18n'
import { api } from '../api'
import type { AdBanner, AdSlotKey } from '../types'

/* ---------------------------------- إعلانات ---------------------------------
   جوج طرق:
   1) Google AdSense — إلا كان client + رقم بلاصة مضبوطين فاللوحة.
   2) بانر راعي — من اللوحة، إلا AdSense ماشي مضبوط فهاد البلاصة.
   ما كاينش popup ولا نافذة جديدة: كليك الراعي كيدوز على /api/ads/c/:id.
------------------------------------------------------------------------------ */

export type AdsSlot = AdSlotKey

type State =
  | { kind: 'adsense'; client: string; slot: string }
  | { kind: 'banner'; ad: AdBanner }
  | null

let adsenseScript: Promise<void> | null = null

function loadAdsense(client: string): Promise<void> {
  // السكريبت كيكون زاد فـindex.html (للتحقق من الموقع)، ما نزيدوهش مرتين
  if (document.querySelector('script[src*="adsbygoogle.js"]')) return Promise.resolve()
  if (!adsenseScript) {
    adsenseScript = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.id = 'adsbygoogle-js'
      script.async = true
      script.crossOrigin = 'anonymous'
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(client)}`
      script.onload = () => resolve()
      script.onerror = () => reject(new Error('adsense'))
      document.head.appendChild(script)
    })
  }
  return adsenseScript
}

function AdsenseUnit({
  client,
  slot,
  onStatus,
}: {
  client: string
  slot: string
  onStatus: (filled: boolean) => void
}) {
  const ref = useRef<HTMLElement>(null)
  const pushed = useRef(false)

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const check = () => {
      const filledNow =
        (node.getAttribute('data-ad-status') || '') === 'filled' || node.getBoundingClientRect().height > 0
      onStatus(filledNow)
    }
    check()
    const observer = new MutationObserver(check)
    observer.observe(node, { attributes: true, attributeFilter: ['data-ad-status'] })
    const resize = new ResizeObserver(check)
    resize.observe(node)
    return () => {
      observer.disconnect()
      resize.disconnect()
    }
  }, [onStatus])

  useEffect(() => {
    const node = ref.current
    if (!node || pushed.current) return
    pushed.current = true
    loadAdsense(client)
      .then(() => {
        const ads = (window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle || []
        ads.push({})
        ;(window as unknown as { adsbygoogle?: unknown[] }).adsbygoogle = ads
      })
      .catch(() => {
        // مانع إعلانات ولا الشبكة طايحة: ما نكشفوش حتى حاجة
      })
  }, [client])

  return (
    <ins
      ref={ref as never}
      className="adsbygoogle"
      style={{ display: 'block' }}
      data-ad-client={client}
      data-ad-slot={slot}
      data-ad-format="auto"
      data-full-width-responsive="true"
    />
  )
}

export function AdSlot({ slot }: { slot: AdsSlot }) {
  const t = useT()
  const [state, setState] = useState<State>(null)
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    let alive = true
    api
      .ads()
      .then((config) => {
        if (!alive) return
        const adsenseSlot = config.adsense?.slots?.[slot] || ''
        if (config.adsense?.enabled && /^\d{6,20}$/.test(adsenseSlot)) {
          setState({ kind: 'adsense', client: config.adsense.client, slot: adsenseSlot })
          return
        }
        const banner = (config.slots[slot] || [])[0]
        if (!banner) return
        setState({ kind: 'banner', ad: banner })
        const key = `crino-ad:${banner.id}`
        try {
          if (sessionStorage.getItem(key)) return
          sessionStorage.setItem(key, '1')
        } catch {
          // المتصفح كيمنع التخزين: كنعدو كل مرة
        }
        api.adView(banner.id)
      })
      .catch(() => {
        // بلا إنترنت ولا السيرفر طايح
      })
    return () => {
      alive = false
    }
  }, [slot])

  if (!state) return null

  const pendingAdsense = state.kind === 'adsense' && !filled

  return (
    <div className={`ad-slot${pendingAdsense ? ' ad-slot-pending' : ''}`}>
      {state.kind === 'adsense' ? (
        <>
          {filled ? <span className="ad-label">{t('ads.label')}</span> : null}
          <div
            className="ad-box adsense"
            style={filled ? undefined : { minHeight: 0, maxHeight: 0, overflow: 'hidden' }}
          >
            <AdsenseUnit client={state.client} slot={state.slot} onStatus={setFilled} />
          </div>
        </>
      ) : (
        <>
          <span className="ad-label">{t('ads.label')}</span>
          <a
            className="ad-box"
            href={api.adClickUrl(state.ad.id)}
            title={state.ad.title}
            rel="noopener noreferrer"
            target="_top"
          >
            <img src={state.ad.image} alt={state.ad.title} loading="lazy" />
          </a>
        </>
      )}
    </div>
  )
}
