import { useEffect, useMemo, useRef, useState } from 'react'
import { ARTICLES } from './articles'
import { LOCALES, STRINGS, deviceLocale, type Dict, type Locale } from './i18n'
import {
  ageMonths,
  clearStoreData,
  currentNap,
  fmtDuration,
  fmtTime,
  lastWakeEnd,
  loadStore,
  nextNapTarget,
  regressionSoon,
  saveStore,
  suggestedBedtime,
  todayStats,
  uid,
  wakeBand,
  weeklyTotals,
  WAKE_BANDS,
  type Baby,
  type Store,
} from './store'

type View = 'landing' | 'demo' | 'app' | 'article'

// الـAPI تعيش على دومين Freebuff؛ الفرونت يُستضاف في دومين نقي (Netlify)
// والـCORS في الـWorker مفتوح (*). نفس الدومين يخدم في الحالتين.
const API_BASE = 'https://layli-baby-sleep-35sr8d-preview.freebuff.site'

function monthLabel(age: number, t: Dict) {
  const m = Math.floor(age)
  if (m < 1) return `${Math.round(age * 4.3)} ${t.weeks}`
  return `${m} ${t.monthsLabel}`
}

function useNow(stepMs = 20000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), stepMs)
    return () => window.clearInterval(id)
  }, [stepMs])
  return now
}

/* ------------------------------- Ad slot ------------------------------- */
// Auto Ads (index.html) تعمل تلقائياً بعد موافقة AdSense على الموقع.
// هذه الخانة اليدوية تظهر فقط إذا ضبطنا slot حقيقي لاحقاً.
const AD_SLOT = ''
function AdBox({ t }: { t: Dict }) {
  if (!AD_SLOT) {
    return (
      <div>
        <p className="ad-slot-note">Ad · {t.footerPrivacy ? '' : ''}Google AdSense</p>
        <div className="ad-box">Google AdSense · Auto Ads</div>
      </div>
    )
  }
  return (
    <div>
      <ins
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client="ca-pub-6286316017230015"
        data-ad-slot={AD_SLOT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  )
}

/* ------------------------------- Install ------------------------------- */
type BIP = Event & { prompt?: () => Promise<void>; userChoice?: Promise<{ outcome: string }> }
function InstallCard({ t }: { t: Dict }) {
  const [deferred, setDeferred] = useState<BIP | null>(
    () => ((window as unknown as { __layliBip?: BIP }).__layliBip as BIP) || null
  )
  const [installed, setInstalled] = useState(
    () => window.matchMedia?.('(display-mode: standalone)').matches || false
  )
  useEffect(() => {
    const onBip = (e: Event) => {
      e.preventDefault()
      setDeferred(e as BIP)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onBip)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBip)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  if (installed) return null
  return (
    <div className="install-card">
      <h3>🌙 {t.installTitle}</h3>
      <p>{t.installText}</p>
      {deferred ? (
        <button
          className="btn-primary install-btn"
          onClick={async () => {
            await deferred.prompt?.()
            setDeferred(null)
          }}
        >
          {t.installBtn}
        </button>
      ) : (
        <p style={{ marginTop: 8 }}>{t.installIos}</p>
      )}
      {typeof window !== 'undefined' &&
      !(window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.() ? (
        <a className="btn-apk" href="/layli-android-v1.0.0.apk" download>
          ⬇️ {t.installApk} · Android · 1.4 MB
        </a>
      ) : null}
    </div>
  )
}

/* ------------------------------- Support ------------------------------- */
type SupClaim = { id: string; claim: string }
type SupThread = {
  ticket: { id: string; name: string; status: string; message: string; createdAt: string; updatedAt: string }
  replies: { author: string; body: string; createdAt: string }[]
}

function SupportCard({ t, locale }: { t: Dict; locale: Locale }) {
  const [name, setName] = useState(() => {
    try { return localStorage.getItem('layli-user') || '' } catch { return '' }
  })
  const [contact, setContact] = useState('')
  const [message, setMessage] = useState('')
  const [replyText, setReplyText] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [threads, setThreads] = useState<SupThread[]>([])
  const [openId, setOpenId] = useState<string | null>(null)

  const getToken = () => {
    try { return localStorage.getItem('layli-token') || '' } catch { return '' }
  }
  const loadClaims = (): SupClaim[] => {
    try { return JSON.parse(localStorage.getItem('layli-support') || '[]') as SupClaim[] } catch { return [] }
  }
  const saveClaims = (c: SupClaim[]) => {
    try { localStorage.setItem('layli-support', JSON.stringify(c.slice(0, 10))) } catch { /* ignore */ }
  }
  const supApi = async (path: string, body?: unknown) => {
    const tok = getToken()
    const res = await fetch(API_BASE + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        ...(tok ? { authorization: 'Bearer ' + tok } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error((data as { error?: string }).error || 'HTTP ' + res.status)
    return data as Record<string, unknown>
  }

  const refresh = async () => {
    const out: SupThread[] = []
    if (getToken()) {
      try {
        const mine = (await supApi('/api/support/mine')) as { tickets?: { id: string }[] }
        for (const tk of mine.tickets || []) {
          try { out.push((await supApi('/api/support/' + tk.id)) as unknown as SupThread) } catch { /* ignore */ }
        }
      } catch { /* ignore */ }
    }
    for (const c of loadClaims()) {
      if (out.some((x) => x.ticket.id === c.id)) continue
      try { out.push((await supApi('/api/support/' + c.id + '?claim=' + encodeURIComponent(c.claim))) as unknown as SupThread) } catch { /* ignore */ }
    }
    out.sort((a, b) => +new Date(b.ticket.updatedAt) - +new Date(a.ticket.updatedAt))
    setThreads(out)
  }

  useEffect(() => {
    refresh().catch(() => {})
    const id = window.setInterval(() => refresh().catch(() => {}), 60000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const send = async () => {
    setMsg('')
    if (message.trim().length < 5) {
      setMsg(locale === 'ar' ? 'الرسالة قصيرة بزاف (5+ أحرف)' : locale === 'fr' ? 'Message trop court (5+ caractères)' : 'Message too short (5+ characters)')
      return
    }
    setBusy(true)
    try {
      const data = await supApi('/api/support', { name: name.trim(), contact: contact.trim(), message: message.trim(), locale, device: 'app' })
      const claims = loadClaims()
      claims.unshift({ id: data.ticketId as string, claim: data.claimCode as string })
      saveClaims(claims)
      setMessage('')
      setMsg('✓ ' + t.supportSent + ' — ' + t.supportClaimHint + ' (' + String(data.claimCode) + ')')
      await refresh()
      setOpenId(data.ticketId as string)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const sendReply = async (id: string) => {
    if (replyText.trim().length < 2) return
    setBusy(true)
    try {
      const c = loadClaims().find((x) => x.id === id)
      await supApi('/api/support/' + id + (c ? '?claim=' + encodeURIComponent(c.claim) : ''), { message: replyText.trim() })
      setReplyText('')
      await refresh()
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const statusLabel = (s: string) => (s === 'answered' ? t.supportAnswered : s === 'closed' ? t.supportClosed : t.supportOpen)

  return (
    <div className="insight-card support-card">
      <div className="lbl">💬 {t.supportTitle}</div>
      <p>{t.supportSub}</p>
      <label className="field">
        <span>{t.supportName}</span>
        <input value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label className="field">
        <span>{t.supportContact}</span>
        <input value={contact} onChange={(e) => setContact(e.target.value)} />
      </label>
      <label className="field">
        <span>{t.supportMessagePh}</span>
        <textarea value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder={t.supportMessagePh} className="sup-textarea" />
      </label>
      <button className="btn-primary" style={{ padding: '10px 18px', fontSize: 13.5 }} onClick={send} disabled={busy}>
        {t.supportSend} ✓
      </button>
      {msg ? <p className="sup-note">{msg}</p> : null}
      <h4 className="sup-mine-title">{t.supportMine}</h4>
      {threads.length === 0 ? <p className="sup-note">{t.supportEmpty}</p> : null}
      {threads.map((th) => (
        <div className="sup-ticket" key={th.ticket.id}>
          <button
            className="sup-ticket-head"
            onClick={() => setOpenId(openId === th.ticket.id ? null : th.ticket.id)}
          >
            <span>{th.ticket.message.slice(0, 64)}{th.ticket.message.length > 64 ? '…' : ''}</span>
            <span className={'sup-chip ' + th.ticket.status}>{statusLabel(th.ticket.status)}</span>
          </button>
          {openId === th.ticket.id ? (
            <div className="sup-thread">
              <div className="sup-msg user">
                <p>{th.ticket.message}</p>
                <small>{fmtTime(th.ticket.createdAt)}</small>
              </div>
              {th.replies.map((rp, i) => (
                <div className={'sup-msg ' + rp.author} key={i}>
                  <p>{rp.body}</p>
                  <small>{fmtTime(rp.createdAt)}</small>
                </div>
              ))}
              {th.ticket.status !== 'closed' ? (
                <div className="sup-reply">
                  <input value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder={t.supportReplyPh} />
                  <button className="ghost-btn" onClick={() => sendReply(th.ticket.id)} disabled={busy}>{t.supportReplyBtn}</button>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      ))}
    </div>
  )
}

/* --------------------------- Dashboard (demo+real) --------------------------- */
export type AppPage = 'today' | 'track' | 'stats' | 'guides' | 'settings'

function Dashboard({
  t,
  locale,
  store,
  setStore,
  isDemo,
  now,
  page,
  setPage,
  onOpenArticle,
  onClearData,
}: {
  t: Dict
  locale: Locale
  store: Store
  setStore: (s: Store) => void
  isDemo?: boolean
  now: Date
  page: AppPage
  setPage: (p: AppPage) => void
  onOpenArticle: (id: string) => void
  onClearData?: () => void
}) {
  const open = currentNap(store.naps)
  const sleeping = !!open
  // فالليل كنسميو «النوم» ماشي «القيلولة» ونبدلو الإيموجي للقمر
  const isNight = now.getHours() >= 19 || now.getHours() < 7
  const target = nextNapTarget(store.baby, store.naps, now)
  const minsLeft = Math.round((+target - +now) / 60000)
  const stats = todayStats(store, now)
  const band = wakeBand(ageMonths(store.baby.birthdate, now))
  const ageMo = ageMonths(store.baby.birthdate, now)
  const wakeStart = lastWakeEnd(store.naps, now)
  const wakePct = sleeping
    ? 0
    : Math.min(100, Math.max(0, ((+now - +wakeStart) / Math.max(1, +target - +wakeStart)) * 100))
  const bedtime = suggestedBedtime(store.baby, store.naps, now)
  const weekly = weeklyTotals(store, now)
  const weeklyMax = Math.max(60, ...weekly.map((d) => d.dayMin + d.nightMin))
  const avgNight = Math.round(weekly.reduce((a, d) => a + d.nightMin, 0) / 7)
  const [copied, setCopied] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [noise, setNoise] = useState<'off' | 'rain' | 'pink'>('off')
  const [trackKind, setTrackKind] = useState<string | null>(null)
  const [trackVal, setTrackVal] = useState('120')
  const audioRef = useRef<{ ctx: AudioContext; src: AudioBufferSourceNode; gain: GainNode } | null>(null)

  const stopNoise = () => {
    try {
      audioRef.current?.src.stop()
      void audioRef.current?.ctx.close()
    } catch {
      // متوقف أصلاً
    }
    audioRef.current = null
    setNoise('off')
  }

  const toggleNoise = (kind: 'rain' | 'pink') => {
    if (noise === kind) {
      stopNoise()
      return
    }
    stopNoise()
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      const ctx = new Ctx()
      const len = ctx.sampleRate * 2
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      let last = 0
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1
        if (kind === 'pink') {
          last = last * 0.94 + white * 0.06 + white * 0.02
          data[i] = last * 3.2
        } else {
          data[i] = white
        }
      }
      const src = ctx.createBufferSource()
      src.buffer = buffer
      src.loop = true
      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = kind === 'rain' ? 900 : 420
      const gain = ctx.createGain()
      gain.gain.value = kind === 'rain' ? 0.16 : 0.22
      src.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      src.start()
      audioRef.current = { ctx, src, gain }
      setNoise(kind)
    } catch {
      setNoise('off')
    }
  }

  useEffect(() => {
    return () => {
      try {
        audioRef.current?.src.stop()
        void audioRef.current?.ctx.close()
      } catch {
        // تجاهل
      }
    }
  }, [])
  const notifiedRef = useRef<string>('')
  const [perm, setPerm] = useState<string>(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported')

  useEffect(() => {
    if (isDemo || sleeping) return
    if (minsLeft <= 15 && minsLeft > 0 && perm === 'granted') {
      const key = target.toISOString()
      if (notifiedRef.current !== key) {
        notifiedRef.current = key
        try {
          new Notification('Layli 🌙', { body: t.alert15 })
        } catch {
          // التنبيهات غير مدعومة بهذه الطريقة
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minsLeft, sleeping, perm])

  const toggleSleep = () => {
    const nowDate = new Date()
    if (sleeping && open) {
      setStore({
        ...store,
        naps: store.naps.map((n) => (n.id === open.id ? { ...n, end: nowDate.toISOString() } : n)),
      })
    } else {
      setStore({
        ...store,
        naps: [...store.naps, { id: uid(), start: nowDate.toISOString(), end: null, kind: 'nap' }],
      })
    }
  }

  const logFeed = () => {
    setStore({ ...store, feeds: [...store.feeds, { id: uid(), at: new Date().toISOString() }] })
  }

  const logDiaper = () => {
    setStore({ ...store, diapers: [...(store.diapers || []), { id: uid(), at: new Date().toISOString() }] })
  }

  const TRACKERS: { kind: string; icon: string; label: string; def: string; unit: string }[] = [
    { kind: 'bottle', icon: '🍼', label: t.trBottle, def: '120', unit: t.amountMl },
    { kind: 'nurse', icon: '🤱', label: t.trNurse, def: '15', unit: t.minsUnit },
    { kind: 'solid', icon: '🥣', label: t.trSolid, def: '', unit: '' },
    { kind: 'diaper-wet', icon: '🧻', label: t.trWet, def: '', unit: '' },
    { kind: 'diaper-dirty', icon: '💩', label: t.trDirty, def: '', unit: '' },
    { kind: 'temp', icon: '🌡️', label: t.trTemp, def: '37.0', unit: t.tempUnit },
    { kind: 'bath', icon: '🛁', label: t.trBath, def: '', unit: '' },
    { kind: 'nightwake', icon: '🌙', label: t.trNightWake, def: '', unit: '' },
  ]

  const saveTrack = () => {
    if (!trackKind) return
    const meta = TRACKERS.find((x) => x.kind === trackKind)
    const needsValue = meta?.unit
    const raw = parseFloat(trackVal.replace(',', '.'))
    const value = needsValue && Number.isFinite(raw) ? raw : undefined
    setStore({
      ...store,
      events: [...(store.events || []), { id: uid(), at: new Date().toISOString(), kind: trackKind as never, value }],
    })
    setTrackKind(null)
  }

  const copyReport = async () => {
    const lines = weekly
      .map((d) => `${d.label}: ${t.daySleep} ${fmtDuration(d.dayMin)} · ${t.nightSleep} ${fmtDuration(d.nightMin)}`)
      .join('\n')
    const text = `${store.baby.name} — ${monthLabel(ageMo, t)}\n${t.todayLog}: ${t.daySleep} ${fmtDuration(stats.dayMin)} · ${t.nightSleep} ${fmtDuration(stats.nightMin)} · ${t.feedsNight} ${stats.feedsToday}\n${t.weeklyTitle}:\n${lines}\n(${t.brand})`
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2500)
    } catch {
      // الحافظة غير متاحة
    }
  }

  const deleteLast = () => {
    if (!store.naps.length) return
    setStore({ ...store, naps: store.naps.slice(0, -1) })
  }

  const deleteNap = (id: string) => {
    setStore({ ...store, naps: store.naps.filter((n) => n.id !== id) })
  }

  const deleteEvent = (id: string) => {
    setStore({ ...store, events: (store.events || []).filter((e) => e.id !== id) })
  }

  const switchDuty = () => setStore({ ...store, duty: store.duty === 'mom' ? 'dad' : 'mom' })

  const countdownText = sleeping
    ? fmtTime(open.start)
    : minsLeft > 0
      ? `${fmtDuration(minsLeft)} ${t.inMin}`
      : t.alert15

  return (
    <div className="shell-app">
      {isDemo ? (
        <>
          <div className="demo-banner">
            {t.demoBadge} — {t.demoTry}
          </div>
          <div className="guide-steps">
            <span>1️⃣ {t.demoGuide1}</span>
            <span>2️⃣ {t.demoGuide2}</span>
            <span>3️⃣ {t.demoGuide3}</span>
          </div>
        </>
      ) : null}

      {!isDemo && store.naps.length === 0 ? (
        <div className="welcome-card">
          <h3>👋 {t.welcomeSteps}</h3>
          <p>✅ {t.stepA}</p>
          <p>⏳ {t.stepB}</p>
          <p>⏳ {t.stepC}</p>
        </div>
      ) : null}

      {page === 'today' ? (
        <>
      <div className={`state-hero${sleeping ? ' sleeping' : ''}`}>
        <div className="orb-wrap">
          <div className="orb">
            <svg className="orb-ring" viewBox="0 0 200 200" aria-hidden="true">
              <circle className="orb-track" cx="100" cy="100" r="88" />
              <circle
                className="orb-prog"
                cx="100"
                cy="100"
                r="88"
                strokeDasharray={553}
                strokeDashoffset={553 * (1 - (sleeping ? Math.min(100, (Math.round((+now - +new Date(open.start)) / 60000) / 75) * 100) : wakePct) / 100)}
              />
            </svg>
            <div className="orb-glass">
              <span className="orb-emoji">{sleeping || isNight ? '🌙' : '☀️'}</span>
              <span className="orb-pct">
                {sleeping
                  ? fmtDuration(Math.round((+now - +new Date(open.start)) / 60000))
                  : `${Math.round(wakePct)}%`}
              </span>
            </div>
          </div>
          <div className="orb-name">{store.baby.name}</div>
          <div className="age-chip">
            {monthLabel(ageMonths(store.baby.birthdate, now), t)} · {t.wakeCol} {band.wwMin}–{band.wwMax} {t.inMin}
          </div>
          <div className="countdown">{sleeping ? fmtDuration(Math.round((+now - +new Date(open.start)) / 60000)) : countdownText}</div>
          <div className="countdown-label">{sleeping ? t.sleepingNow : isNight ? t.nextSleepIn : t.nextNapIn}</div>
          <div className="state-sub">
            {sleeping ? `${t.sleepingNow} · ${fmtTime(open.start)}` : t.awakeNow}
          </div>
        </div>
        {!sleeping && minsLeft <= 15 && minsLeft > 0 ? <div className="alert15">⏰ {t.alert15}</div> : null}
        <button className={`big-toggle${sleeping ? ' wake' : ''}`} onClick={toggleSleep}>
          {sleeping ? t.wakeUp : t.startNap}
        </button>
      </div>

      <div className="stats-row">
        <div className="stat-mini"><b>{fmtDuration(stats.dayMin)}</b><span>{t.daySleep}</span></div>
        <div className="stat-mini"><b>{fmtDuration(stats.nightMin)}</b><span>{t.nightSleep}</span></div>
        <div className="stat-mini"><b>{stats.napsToday}</b><span>{t.napsToday}</span></div>
        <div className="stat-mini"><b>{stats.feedsToday + (stats.counts.bottle || 0) + (stats.counts.nurse || 0)}</b><span>{t.feedsNight}</span></div>
      </div>
        </>
      ) : null}

      {page === 'stats' ? (
      <div className="insight-grid">
        <div className="insight-card">
          <div className="lbl">{t.ageInsight}</div>
          <div className="big">{band.wwMin}–{band.wwMax} {t.inMin}</div>
          <div className="sub">{t.expectedNaps}: {band.napsTypical} · {t.napsToday}: {stats.napsToday}</div>
          {regressionSoon(ageMo) ? <div className="regr">📈 {t.regressionSoon}</div> : null}
        </div>
        <div className="insight-card">
          <div className="lbl">{t.bedtimeSuggest}</div>
          <div className="big">🌙 {fmtTime(bedtime.toISOString())}</div>
          <div className="sub">{t.nightSleep}: {fmtDuration(stats.nightMin)}</div>
        </div>
      </div>
      ) : null}

      {page === 'today' ? (
        <>
      <div className="duty-card">
        <div>
          <div className="lbl">{t.duty}</div>
          <div className="who">{store.duty === 'mom' ? t.mom : t.dad} {store.duty === 'mom' ? '🤱' : '🧑‍🍼'}</div>
        </div>
        <button className="ghost-btn" onClick={switchDuty}>⇄ {t.switchDuty}</button>
      </div>
        </>
      ) : null}

      {page === 'track' ? (
        <>
      <h3 className="section-title-app">{t.trackTitle}</h3>
      <div className="tracker-grid">
        {TRACKERS.map((x) => (
          <button
            key={x.kind}
            className={`tracker-tile${trackKind === x.kind ? ' active' : ''}`}
            onClick={() => {
              setTrackKind(trackKind === x.kind ? null : x.kind)
              setTrackVal(x.def)
            }}
          >
            <span className="tic">{x.icon}</span>
            <span>{x.label}</span>
            {(stats.counts[x.kind] || 0) > 0 ? <b>{stats.counts[x.kind]}</b> : null}
          </button>
        ))}
      </div>
      {trackKind ? (
        <div className="track-form">
          {(() => {
            const meta = TRACKERS.find((x) => x.kind === trackKind)
            return meta?.unit ? (
              <input
                type="number"
                inputMode="decimal"
                value={trackVal}
                onChange={(e) => setTrackVal(e.target.value)}
                aria-label={meta.unit}
              />
            ) : null
          })()}
          <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>
            {TRACKERS.find((x) => x.kind === trackKind)?.unit}
          </span>
          <button className="btn-primary" style={{ padding: '10px 18px', fontSize: 13.5 }} onClick={saveTrack}>
            {t.saveLog} ✓
          </button>
        </div>
      ) : null}

      <h3 className="section-title-app">{t.todayEvents}</h3>
      <div className="log-list">
        {([
          ...store.naps.map((n) => ({
            id: n.id,
            at: n.start,
            icon: n.kind === 'night' ? '🌙' : '☀️',
            label: `${fmtTime(n.start)} — ${n.end ? fmtTime(n.end) : '…'}`,
            del: () => deleteNap(n.id),
          })),
          ...(store.events || []).map((ev) => {
            const meta = TRACKERS.find((x) => x.kind === ev.kind)
            return {
              id: ev.id,
              at: ev.at,
              icon: meta?.icon || '•',
              label: `${meta ? meta.label : ev.kind}${ev.value ? ` · ${ev.value}${meta?.unit ? ' ' + meta.unit : ''}` : ''} · ${fmtTime(ev.at)}`,
              del: () => deleteEvent(ev.id),
            }
          }),
        ]
          .sort((a, b) => +new Date(b.at) - +new Date(a.at))
          .slice(0, 25)
          .map((x) => (
            <div className="log-item" key={x.id}>
              <span>{x.icon} {x.label}</span>
              <button className="del" onClick={x.del}>{t.deleteEntry}</button>
            </div>
          )))}
      </div>
        </>
      ) : null}

      {page === 'today' ? (
        <>
      <div style={{ display: 'flex', gap: 8, marginTop: 14, flexWrap: 'wrap' }}>
        <button className="ghost-btn" style={{ flex: 1 }} onClick={deleteLast}>{t.deleteEntry}</button>
        {!isDemo ? (
          <button
            className="ghost-btn"
            style={{ flex: 1 }}
            onClick={async () => {
              try {
                const p = await Notification.requestPermission()
                setPerm(p)
              } catch {
                setPerm('denied')
              }
            }}
          >
            🔔 {perm === 'granted' ? t.alertsOn : t.enableAlerts}
          </button>
        ) : null}
      </div>

      <h3 className="section-title-app">{t.todayLog}</h3>
      <div className="log-list">
        {store.naps.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: 14 }}>{t.emptyToday}</p>
        ) : (
          [...store.naps]
            .slice(-8)
            .reverse()
            .map((n) => (
              <div className="log-item" key={n.id}>
                <span>
                  {n.kind === 'night' ? '🌙' : '☀️'} {fmtTime(n.start)} — {n.end ? fmtTime(n.end) : '…'}
                </span>
                <span style={{ color: 'var(--muted)', fontSize: 12.5 }}>
                  {n.end ? fmtDuration(Math.round((+new Date(n.end) - +new Date(n.start)) / 60000)) : t.sleepingNow}
                </span>
              </div>
            ))
        )}
      </div>
        </>
      ) : null}

      {page === 'stats' ? (
        <>
      <div className="insight-card" style={{ marginTop: 16 }}>
        <div className="lbl">🎵 {t.whiteNoise}</div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <button className={`ghost-btn${noise === 'rain' ? ' active-noise' : ''}`} onClick={() => toggleNoise('rain')}>🌧️ {t.noiseRain}</button>
          <button className={`ghost-btn${noise === 'pink' ? ' active-noise' : ''}`} onClick={() => toggleNoise('pink')}>🎧 {t.noisePink}</button>
          {noise !== 'off' ? (
            <button className="ghost-btn" onClick={stopNoise}>⏹ {t.noiseStop}</button>
          ) : null}
        </div>
      </div>

      <div className="insight-card" style={{ marginTop: 16 }}>
        <div className="lbl">📊 {t.weeklyTitle}</div>
        <div className="week-bars" aria-hidden="true">
          {weekly.map((d, i) => (
            <div className="week-col" key={i}>
              <div className="week-stack">
                <i className="wk-night" style={{ height: `${Math.max(4, (d.nightMin / weeklyMax) * 100)}%` }} />
                <i className="wk-day" style={{ height: `${Math.max(2, (d.dayMin / weeklyMax) * 100)}%` }} />
              </div>
              <span>{d.label}</span>
            </div>
          ))}
        </div>
        <svg className="spark" viewBox="0 0 100 32" preserveAspectRatio="none" aria-hidden="true">
          <polyline
            fill="none"
            stroke="#ffb86b"
            strokeWidth="2.5"
            strokeLinecap="round"
            points={weekly
              .map((d, i) => `${(i * 100) / 6},${30 - (d.nightMin / Math.max(60, ...weekly.map((x) => x.nightMin))) * 26}`)
              .join(' ')}
          />
        </svg>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginTop: 8, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 13, color: 'var(--muted)' }}>
            {t.weeklyAvg}: <b style={{ color: 'var(--text)' }}>{fmtDuration(avgNight)}</b>
          </span>
          <button className="ghost-btn" onClick={copyReport}>{copied ? t.reportCopied : '📋 ' + t.copyReport}</button>
        </div>
        <div style={{ display: 'flex', gap: 14, fontSize: 11.5, color: 'var(--muted)', marginTop: 8 }}>
          <span><i className="dot" style={{ background: '#8b7cf0' }} /> {t.nightSleep}</span>
          <span><i className="dot" style={{ background: '#ffb86b' }} /> {t.daySleep}</span>
        </div>
      </div>
        </>
      ) : null}

      {page === 'today' || page === 'stats' ? (
        <>
      <div className="help-zone">
        <h3 className="section-title-app">💡 {t.helpTitle}</h3>
        <div className="help-grid">
          <div className="insight-card"><div className="big" style={{ fontSize: 17 }}>☀️ {t.help1t}</div><p>{t.help1d}</p></div>
          <div className="insight-card"><div className="big" style={{ fontSize: 17 }}>🌙 {t.help2t}</div><p>{t.help2d}</p></div>
          <div className="insight-card"><div className="big" style={{ fontSize: 17 }}>🤝 {t.help3t}</div><p>{t.help3d}</p></div>
        </div>
        <div className="faq-list">
          <details><summary>{t.faq1q}</summary><p>{t.faq1a}</p></details>
          <details><summary>{t.faq2q}</summary><p>{t.faq2a}</p></details>
          <details><summary>{t.faq3q}</summary><p>{t.faq3a}</p></details>
          <details><summary>{t.faq4q}</summary><p>{t.faq4a}</p></details>
        </div>
      </div>
        </>
      ) : null}

      {page === 'guides' ? (
        <div className="guide-grid">
          {ARTICLES.map((a) => (
            <div className="card3d guide-card" key={a.id} onClick={() => onOpenArticle(a.id)} role="button" tabIndex={0}>
              <span className="ic">{a.icon}</span>
              <h3>{a.title[locale] || a.title.ar}</h3>
              <p>{a.excerpt[locale] || a.excerpt.ar}</p>
              <p className="mins" style={{ marginTop: 10 }}>{a.mins} {t.minsRead} · {t.read} →</p>
            </div>
          ))}
        </div>
      ) : null}

      {page === 'settings' ? (
        <>
          <div className="insight-card" style={{ marginTop: 16 }}>
            <div className="lbl">👶 {t.babyInfo}</div>
            <div className="big" style={{ fontSize: 20 }}>{store.baby.name}</div>
            <div className="sub">{monthLabel(ageMo, t)} · {store.baby.birthdate}</div>
          </div>
          <SyncCard t={t} locale={locale} store={store} setStore={setStore} />
          <SupportCard t={t} locale={locale} />
          <div className="insight-card" style={{ marginTop: 16 }}>
            <div className="lbl">🗑️ {t.clearData}</div>
            <p>{t.noSignup}</p>
            <button
              className="ghost-btn"
              style={{ marginTop: 10, color: 'var(--pink)', borderColor: 'rgba(255,143,171,0.5)' }}
              onClick={() => {
                if (confirmClear) {
                  setConfirmClear(false)
                  onClearData?.()
                } else {
                  setConfirmClear(true)
                }
              }}
            >
              {confirmClear ? t.clearConfirm : t.clearData}
            </button>
          </div>
        </>
      ) : null}

      {!isDemo && (page === 'today' || page === 'settings') ? <InstallCard t={t} /> : null}

      <nav className="app-nav" aria-label="App">
        {([
          { p: 'today' as AppPage, ic: '🌙', l: t.navToday },
          { p: 'track' as AppPage, ic: '🍼', l: t.navTrack },
          { p: 'stats' as AppPage, ic: '📊', l: t.navStats },
          { p: 'guides' as AppPage, ic: '📚', l: t.guidesTitle },
          { p: 'settings' as AppPage, ic: '⚙️', l: t.navSettings },
        ]).map((x) => (
          <button
            key={x.p}
            className={page === x.p ? 'active' : ''}
            onClick={() => {
              setPage(x.p)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          >
            <span>{x.ic}</span>
            <span>{x.l}</span>
          </button>
        ))}
      </nav>
    </div>
  )
}

function demoStore(t: Dict): Store {
  const now = Date.now()
  const at = (minsAgo: number) => new Date(now - minsAgo * 60000).toISOString()
  const birth = new Date(now - 4 * 30.44 * 24 * 3600 * 1000)
  return {
    baby: { name: t.demoBaby, birthdate: birth.toISOString().slice(0, 10) },
    naps: [
      { id: 'demo-night', start: at(13 * 60), end: at(95), kind: 'night' },
      { id: 'demo-nap1', start: at(95 + 20), end: at(95), kind: 'nap' },
    ],
    feeds: [{ id: 'demo-feed', at: at(60) }],
    diapers: [{ id: 'demo-diaper', at: at(240) }],
    events: [
      { id: 'demo-ev1', at: at(300), kind: 'bottle', value: 120 },
      { id: 'demo-ev2', at: at(180), kind: 'nurse', value: 20 },
      { id: 'demo-ev3', at: at(120), kind: 'diaper-wet' },
      { id: 'demo-ev4', at: at(90), kind: 'temp', value: 37.2 },
      { id: 'demo-ev5', at: at(420), kind: 'nightwake' },
      { id: 'demo-ev6', at: at(360), kind: 'bath' },
    ],
    duty: 'mom',
  }
}

/* --------------------------------- App --------------------------------- */
/* ------------------------------- Account sync (optional) ------------------------------- */
function SyncCard({
  t,
  locale,
  store,
  setStore,
}: {
  t: Dict
  locale: Locale
  store: Store | null
  setStore: (s: Store) => void
}) {
  const [token, setToken] = useState<string>(() => {
    try { return localStorage.getItem('layli-token') || '' } catch { return '' }
  })
  const [userName, setUserName] = useState<string>(() => {
    try { return localStorage.getItem('layli-user') || '' } catch { return '' }
  })
  const [mode, setMode] = useState<'login' | 'create'>('login')
  const [code, setCode] = useState('')
  const [pass, setPass] = useState('')
  const [name, setName] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const L = {
    title: locale === 'ar' ? 'حساب ومزامنة (اختياري)' : locale === 'fr' ? 'Compte et synchro (optionnel)' : 'Account & sync (optional)',
    code: locale === 'ar' ? 'الكود (مثال: LAYLI42)' : locale === 'fr' ? 'Code (ex. LAYLI42)' : 'Code (e.g. LAYLI42)',
    pass: locale === 'ar' ? 'كلمة السر' : locale === 'fr' ? 'Mot de passe' : 'Password',
    name: locale === 'ar' ? 'اسمك' : locale === 'fr' ? 'Ton prénom' : 'Your name',
    login: locale === 'ar' ? 'دخول' : locale === 'fr' ? 'Connexion' : 'Log in',
    create: locale === 'ar' ? 'أنشئ حساب' : locale === 'fr' ? 'Créer un compte' : 'Create account',
    push: locale === 'ar' ? 'زامن الآن ☁️' : locale === 'fr' ? 'Synchroniser ☁️' : 'Sync now ☁️',
    logout: locale === 'ar' ? 'خروج' : locale === 'fr' ? 'Se déconnecter' : 'Log out',
    connected: locale === 'ar' ? 'متصل' : locale === 'fr' ? 'Connecté' : 'Connected',
    note: locale === 'ar'
      ? 'بلا حساب، بياناتك تبقى في جهازك فقط. مع الحساب تقدر تزامنها وتشوفها من ليتينيشن المدير.'
      : locale === 'fr'
        ? 'Sans compte, vos données restent sur votre appareil. Avec un compte, vous pouvez les synchroniser.'
        : 'Without an account your data stays on your device. With one you can sync it across devices.',
  }

  const api = async (path: string, body?: unknown, tok?: string) => {
    const res = await fetch(API_BASE + path, {
      method: body ? 'POST' : 'GET',
      headers: {
        'content-type': 'application/json',
        ...(tok || token ? { authorization: 'Bearer ' + (tok || token) } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || 'HTTP ' + res.status)
    return data
  }

  useEffect(() => {
    if (!token) return
    const beat = () => {
      api('/api/presence', { device: navigator.userAgent.slice(0, 64) + (window.matchMedia?.('(display-mode: standalone)').matches ? ' [installed]' : '') }).catch(() => {})
    }
    beat()
    const id = window.setInterval(beat, 60000)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  const pull = async (tok: string) => {
    try {
      const res = await api('/api/sync', undefined, tok)
      if (res?.data?.baby) {
        const d = res.data as Store
        setStore({ ...d, diapers: d.diapers || [], events: d.events || [] })
      }
    } catch {
      // المزامنة اختيارية
    }
  }

  const submit = async () => {
    setBusy(true)
    setMsg('')
    try {
      const data =
        mode === 'create'
          ? await api('/api/setup', { name: name.trim(), code: code.trim().toUpperCase(), password: pass })
          : await api('/api/login', { code: code.trim().toUpperCase(), password: pass })
      const tok = data.token as string
      const uname = (data.user?.name as string) || name.trim()
      try {
        localStorage.setItem('layli-token', tok)
        localStorage.setItem('layli-user', uname)
      } catch { /* ignore */ }
      setToken(tok)
      setUserName(uname)
      if (mode === 'create') {
        if (store) await api('/api/sync', { data: store }, tok).catch(() => {})
      } else {
        await pull(tok)
      }
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  const push = async () => {
    if (!store) return
    setMsg('')
    try {
      await api('/api/sync', { data: store })
      setMsg('✓ ' + L.connected)
    } catch (e) {
      setMsg(e instanceof Error ? e.message : String(e))
    }
  }

  const logout = async () => {
    await api('/api/logout', {}).catch(() => {})
    try {
      localStorage.removeItem('layli-token')
      localStorage.removeItem('layli-user')
    } catch { /* ignore */ }
    setToken('')
    setUserName('')
  }

  return (
    <div className="insight-card" style={{ marginTop: 16 }}>
      <div className="lbl">☁️ {L.title}</div>
      {token ? (
        <>
          <p style={{ marginTop: 8 }}>
            ✅ {L.connected} — <b>{userName}</b>
          </p>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className="ghost-btn" style={{ flex: 1 }} onClick={push}>{L.push}</button>
            <button className="ghost-btn" onClick={logout}>{L.logout}</button>
          </div>
        </>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button className={`ghost-btn${mode === 'login' ? ' active-noise' : ''}`} style={{ flex: 1 }} onClick={() => setMode('login')}>{L.login}</button>
            <button className={`ghost-btn${mode === 'create' ? ' active-noise' : ''}`} style={{ flex: 1 }} onClick={() => setMode('create')}>{L.create}</button>
          </div>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            {mode === 'create' ? (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={L.name}
                style={{ padding: '11px 13px', borderRadius: 12, border: '1px solid var(--line)', background: 'rgba(255,255,255,0.07)', color: 'var(--text)', fontSize: 15 }}
              />
            ) : null}
            <input
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder={L.code}
              style={{ padding: '11px 13px', borderRadius: 12, border: '1px solid var(--line)', background: 'rgba(255,255,255,0.07)', color: 'var(--text)', fontSize: 15 }}
            />
            <input
              type="password"
              value={pass}
              onChange={(e) => setPass(e.target.value)}
              placeholder={L.pass}
              style={{ padding: '11px 13px', borderRadius: 12, border: '1px solid var(--line)', background: 'rgba(255,255,255,0.07)', color: 'var(--text)', fontSize: 15 }}
            />
          </div>
          <button className="btn-primary" style={{ width: '100%', marginTop: 12 }} disabled={busy} onClick={submit}>
            {mode === 'create' ? L.create : L.login}
          </button>
          <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 10, lineHeight: 1.7 }}>{L.note}</p>
        </>
      )}
      {msg ? <p style={{ fontSize: 13, color: 'var(--peach)', marginTop: 8 }}>{msg}</p> : null}
    </div>
  )
}

export default function App() {
  const [locale, setLocale] = useState<Locale>(() => deviceLocale())
  const t = STRINGS[locale] || STRINGS.ar
  const now = useNow()
  const [view, setView] = useState<View>(() => {
    const p = window.location.pathname.replace(/\/+$/, '')
    if (p.endsWith('/demo')) return 'demo'
    if (p.endsWith('/app')) return 'app'
    return 'landing'
  })
  const [articleId, setArticleId] = useState<string | null>(null)
  const [page, setPage] = useState<AppPage>('today')
  const [articleFrom, setArticleFrom] = useState<'landing' | 'app'>('landing')
  const [store, setStoreState] = useState<Store | null>(() => loadStore())
  const [demo, setDemo] = useState<Store>(() => demoStore(STRINGS[deviceLocale()] || STRINGS.ar))
  const [babyName, setBabyName] = useState('')
  const [birth, setBirth] = useState('')
  const [showInstall, setShowInstall] = useState(false)

  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = t.dir
    try {
      localStorage.setItem('layli-locale', locale)
    } catch { /* ignore */ }
  }, [locale, t.dir])

  // قياس التثبيتات الحقيقية (مرة/يوم لكل جهاز) — يظهر العداد في كونسول الأدمن
  useEffect(() => {
    const ping = () => {
      const today = new Date().toISOString().slice(0, 10)
      try {
        if (localStorage.getItem('layli-install-ping') === today) return
        localStorage.setItem('layli-install-ping', today)
      } catch { return }
      const ua = navigator.userAgent || ''
      const platform = /Android/i.test(ua) ? 'android' : /iPhone|iPad/i.test(ua) ? 'ios' : 'desktop'
      fetch(API_BASE + '/api/install-ping', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ platform }),
      }).catch(() => {})
    }
    // قياس الزيارات (مرة/يوم لكل جهاز) — للتمييز بين مشكل الوصول ومشكل التحويل
    try {
      const todayV = new Date().toISOString().slice(0, 10)
      if (localStorage.getItem('layli-visit-ping') !== todayV) {
        localStorage.setItem('layli-visit-ping', todayV)
        fetch(API_BASE + '/api/install-ping', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ platform: 'visit' }),
        }).catch(() => {})
      }
    } catch { /* ignore */ }
    if (window.matchMedia?.('(display-mode: standalone)').matches) ping()
    const onInstalled = () => ping()
    window.addEventListener('appinstalled', onInstalled)
    return () => window.removeEventListener('appinstalled', onInstalled)
  }, [])

  useEffect(() => {
    if (view === 'demo') setDemo(demoStore(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view])

  const setStore = (s: Store) => {
    setStoreState(s)
    saveStore(s)
  }

  // اختصارات الشاشة الرئيسية (PWA shortcuts): /app?action=start-nap | log-feed
  useEffect(() => {
    if (view !== 'app' || !store) return
    const params = new URLSearchParams(window.location.search)
    const action = params.get('action')
    if (!action) return
    if (action === 'log-feed') setPage('track')
    if (action === 'start-nap' && !currentNap(store.naps)) {
      setStore({ ...store, naps: [...store.naps, { id: uid(), start: new Date().toISOString(), end: null, kind: 'nap' }] })
      setPage('today')
    }
    try { window.history.replaceState({}, '', '/app') } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view, store])

  const createBaby = () => {
    const name = babyName.trim()
    if (name.length < 1 || !birth) return
    const s: Store = { baby: { name, birthdate: birth }, naps: [], feeds: [], duty: 'mom' }
    setStore(s)
    setView('app')
  }

  const go = (v: View, article?: string) => {
    setView(v)
    if (article) setArticleId(article)
    window.scrollTo({ top: 0 })
    try {
      window.history.pushState({}, '', v === 'landing' ? '/' : `/${v}${article ? '?a=' + article : ''}`)
    } catch { /* ignore */ }
  }

  const openArticle = (id: string, from: 'landing' | 'app') => {
    setArticleFrom(from)
    if (from === 'app') setPage('guides')
    go('article', id)
  }

  const clearAllData = () => {
    clearStoreData()
    setStoreState(null)
    setPage('today')
  }

  const langSwitch = (
    <div className="lang-switch" role="group" aria-label="Language">
      {LOCALES.map((l) => (
        <button key={l} className={locale === l ? 'active' : ''} onClick={() => setLocale(l)} aria-pressed={locale === l}>
          {l === 'ar' ? 'عربي' : l === 'fr' ? 'FR' : 'EN'}
        </button>
      ))}
    </div>
  )

  const header = (demoMode?: boolean) => (
    <header className="topbar">
      <div className="brand">
        <div className="brand-moon">🌙</div>
        <div>
          <div className="brand-name">{t.brand}</div>
          <div className="brand-sub">{t.tagline}</div>
        </div>
      </div>
      <div className="top-actions">
        {langSwitch}
        {!demoMode ? (
          <>
            <button className="ghost-btn" onClick={() => { setPage('settings'); go('app') }}>{t.loginAccount}</button>
            <button className="ghost-btn" onClick={() => go('demo')}>{t.ctaDemo}</button>
            <button className="btn-primary" style={{ padding: '10px 18px', fontSize: 13.5 }} onClick={() => go('app')}>
              {t.ctaStart}
            </button>
          </>
        ) : (
          <button className="ghost-btn" onClick={() => go('landing')}>← {t.back}</button>
        )}
      </div>
    </header>
  )

  const footer = (
    <footer className="footer">
      <div>
        <a href="/privacy.html">{t.footerPrivacy}</a>·<a href="/articles">{t.guidesTitle}</a>
      </div>
      <div>
        <button
          onClick={() => { setPage('settings'); go('app') }}
          style={{ background: 'none', border: 0, color: 'var(--peach)', font: 'inherit', cursor: 'pointer', padding: 0, textDecoration: 'underline' }}
        >
          {t.footerContact}
        </button>
      </div>
      <div>{t.disclaimer}</div>
    </footer>
  )

  /* ---------- article reader ---------- */
  if (view === 'article' && articleId) {
    const art = ARTICLES.find((a) => a.id === articleId)
    if (art) {
      return (
        <div className="page">
          {header()}
          <button className="ghost-btn" onClick={() => go(articleFrom === 'app' ? 'app' : 'landing')}>← {t.back}</button>
          <h1 style={{ fontSize: 34, marginTop: 18, textAlign: 'center' }}>
            {art.icon} {art.title[locale] || art.title.ar}
          </h1>
          <p style={{ textAlign: 'center', color: 'var(--muted)', marginTop: 8 }}>
            {art.mins} {t.minsRead}
          </p>
          <div className="article-body">
            {(art.body[locale] || art.body.ar || []).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <div className="disclaimer">{t.disclaimer}</div>
            <AdBox t={t} />
          </div>
          {footer}
        </div>
      )
    }
  }

  /* ---------- demo ---------- */
  if (view === 'demo') {
    return (
      <div className="page">
        {header(true)}
        <Dashboard t={t} locale={locale} store={demo} setStore={setDemo} isDemo now={now} page={page} setPage={setPage} onOpenArticle={(id) => openArticle(id, 'app')} onClearData={clearAllData} />
        <div style={{ textAlign: 'center', marginTop: 26 }}>
          <button className="btn-primary" onClick={() => go('app')}>{t.ctaStart}</button>
        </div>
        {footer}
      </div>
    )
  }

  /* ---------- real app ---------- */
  if (view === 'app') {
    return (
      <div className="page">
        {header(true)}
        {!store ? (
          <div className="shell-app">
            <div className="onboard-card">
              <div style={{ fontSize: 46, textAlign: 'center' }}>🌙</div>
              <h2 style={{ textAlign: 'center', fontSize: 24, margin: '10px 0 20px' }}>{t.onboarding}</h2>
              <label className="field">
                <span>{t.babyName}</span>
                <input value={babyName} onChange={(e) => setBabyName(e.target.value)} placeholder={t.demoBaby} />
              </label>
              <label className="field">
                <span>{t.birthDate}</span>
                <input type="date" value={birth} onChange={(e) => setBirth(e.target.value)} />
              </label>
              <button className="btn-primary" style={{ width: '100%' }} onClick={createBaby} disabled={!babyName.trim() || !birth}>
                {t.create}
              </button>
              <p style={{ color: 'var(--muted)', fontSize: 12.5, marginTop: 12, textAlign: 'center' }}>{t.noSignup}</p>
            </div>
            <SyncCard t={t} locale={locale} store={store} setStore={setStore} />
          </div>
        ) : (
          <>
            <Dashboard t={t} locale={locale} store={store} setStore={setStore} now={now} page={page} setPage={setPage} onOpenArticle={(id) => openArticle(id, 'app')} onClearData={clearAllData} />
          </>
        )}
        {footer}
      </div>
    )
  }

  /* ---------- landing ---------- */
  const demoTarget = nextNapTarget(demo.baby, demo.naps, now)
  const demoMins = Math.max(0, Math.round((+demoTarget - +now) / 60000))
  const demoPct = Math.min(100, Math.max(6, 100 - (demoMins / 135) * 100))

  return (
    <div className="page">
      {header()}

      <section className="hero">
        <div>
          <span className="badge">✨ {t.heroBadge}</span>
          <h1>{t.heroTitle}</h1>
          <p className="hero-sub">{t.heroSub}</p>
          <div className="hero-ctas">
            <button className="btn-primary" onClick={() => go('app')}>{t.ctaStart}</button>
            <button className="btn-ghost-lg" onClick={() => go('demo')}>🌙 {t.ctaDemo}</button>
            <button className="btn-ghost-lg" onClick={() => setShowInstall((v) => !v)}>📲 {t.installTitle}</button>
          </div>
          <p className="no-signup">{t.noSignup}</p>
          <div className="hero-stats">
            <div className="stat-chip"><b>{t.heroStat1}</b><span>{t.heroStat1s}</span></div>
            <div className="stat-chip"><b>{t.heroStat2}</b><span>{t.heroStat2s}</span></div>
            <div className="stat-chip"><b>{t.heroStat3}</b><span>{t.heroStat3s}</span></div>
          </div>
          {showInstall ? (
            <div style={{ maxWidth: 480 }}>
              <InstallCard t={t} />
            </div>
          ) : null}
        </div>
        <div className="phone" aria-hidden="true">
          <div className="phone-screen">
            <div className="phone-moon">🌙</div>
            <div className="phone-name">{t.demoBaby} · {t.demoAge}</div>
            <div className="phone-count">
              {t.nextNapIn} {fmtDuration(demoMins)} {t.inMin}
            </div>
            <div className="phone-bar"><i style={{ width: `${demoPct}%` }} /></div>
            <button className="phone-btn" onClick={() => go('demo')}>{t.startNap}</button>
          </div>
        </div>
      </section>

      <section className="section showcase">
        <h2>{t.showTitle}</h2>
        <p className="section-sub">{t.showSub}</p>
        <div className="trust-row">
          <span className="trust-chip mint">✓ {t.noSignup}</span>
          <span className="trust-chip">AR · FR · EN</span>
          <span className="trust-chip peach">PWA · {t.installTitle}</span>
        </div>
        <div className="shot-row">
          <figure className="shot-card tilt-l">
            <div className="shot-phone">
              <div className="phone-screen mini">
                <div className="phone-moon">🌙</div>
                <div className="phone-name">{t.demoBaby} · {t.demoAge}</div>
                <div className="phone-count">{t.nextNapIn} {fmtDuration(demoMins)} {t.inMin}</div>
                <div className="phone-bar"><i style={{ width: `${demoPct}%` }} /></div>
                <button className="phone-btn" onClick={() => go('demo')}>{t.startNap}</button>
              </div>
            </div>
            <figcaption><h3>{t.shot1t}</h3><p>{t.shot1s}</p></figcaption>
          </figure>
          <figure className="shot-card">
            <div className="shot-phone">
              <div className="phone-screen mini">
                <div className="shot-grid">
                  {[
                    { ic: '🍼', l: t.trBottle },
                    { ic: '🤱', l: t.trNurse },
                    { ic: '🥣', l: t.trSolid },
                    { ic: '🧻', l: t.trWet },
                    { ic: '💩', l: t.trDirty },
                    { ic: '🌡️', l: t.trTemp },
                    { ic: '🛁', l: t.trBath },
                    { ic: '🌙', l: t.trNightWake },
                  ].map((x) => (
                    <div className="shot-tile" key={x.l}><span>{x.ic}</span><small>{x.l}</small></div>
                  ))}
                </div>
              </div>
            </div>
            <figcaption><h3>{t.shot2t}</h3><p>{t.shot2s}</p></figcaption>
          </figure>
          <figure className="shot-card tilt-r">
            <div className="shot-phone">
              <div className="phone-screen mini">
                <div className="shot-chart" aria-hidden="true">
                  {[46, 62, 38, 70, 54, 80, 66].map((h, i) => (
                    <div className="week-col" key={i}>
                      <div className="week-stack" style={{ height: 86 }}>
                        <i className="wk-night" style={{ height: `${h}%` }} />
                        <i className="wk-day" style={{ height: `${Math.max(8, 52 - h / 3)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="phone-count" style={{ marginTop: 12 }}>{t.weeklyTitle}</div>
              </div>
            </div>
            <figcaption><h3>{t.shot3t}</h3><p>{t.shot3s}</p></figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <h2>{t.howTitle}</h2>
        <div className="steps">
          {[
            { n: 1, t: t.how1t, d: t.how1d },
            { n: 2, t: t.how2t, d: t.how2d },
            { n: 3, t: t.how3t, d: t.how3d },
          ].map((s) => (
            <div className="card3d" key={s.n}>
              <div className="step-num">{s.n}</div>
              <h3>{s.t}</h3>
              <p>{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t.featuresTitle}</h2>
        <div className="grid3">
          {[
            { ic: '⏰', t: t.f1t, d: t.f1d },
            { ic: '🤝', t: t.f2t, d: t.f2d },
            { ic: '📈', t: t.f3t, d: t.f3d },
            { ic: '🍼', t: t.f4t, d: t.f4d },
            { ic: '📋', t: t.f5t, d: t.f5d },
            { ic: '📴', t: t.f6t, d: t.f6d },
          ].map((f) => (
            <div className="card3d" key={f.t}>
              <span className="ic">{f.ic}</span>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t.trackTitle}</h2>
        <div className="tracker-chips">
          {[
            { ic: '🍼', l: t.trBottle }, { ic: '🤱', l: t.trNurse }, { ic: '🥣', l: t.trSolid },
            { ic: '🧻', l: t.trWet }, { ic: '💩', l: t.trDirty }, { ic: '🌡️', l: t.trTemp },
            { ic: '🛁', l: t.trBath }, { ic: '🌙', l: t.trNightWake }, { ic: '☀️', l: t.startNap }, { ic: '⏰', l: t.alert15 },
          ].map((x) => (
            <span className="tracker-chip" key={x.l}>{x.ic} {x.l}</span>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t.tableTitle}</h2>
        <div className="wake-card">
          <table className="wake-table">
            <thead>
              <tr><th>{t.ageCol}</th><th>{t.wakeCol}</th><th>{t.napsCol}</th></tr>
            </thead>
            <tbody>
              {WAKE_BANDS.slice(0, 8).map((b, i) => (
                <tr key={b.labelAr}>
                  <td>{(locale === 'ar' ? ['0–1 شهر', '1–2 أشهر', '2–4 أشهر', '4–6 أشهر', '6–9 أشهر', '9–12 شهر', '12–18 شهر', '18–24 شهر'] : locale === 'fr' ? ['0–1 mois', '1–2 mois', '2–4 mois', '4–6 mois', '6–9 mois', '9–12 mois', '12–18 mois', '18–24 mois'] : ['0–1 month', '1–2 months', '2–4 months', '4–6 months', '6–9 months', '9–12 months', '12–18 months', '18–24 months'])[i]}</td>
                  <td>{Math.floor(b.wwMin / 60) > 0 ? `${Math.floor(b.wwMin / 60)}:${String(b.wwMin % 60).padStart(2, '0')}` : b.wwMin} – {Math.floor(b.wwMax / 60) > 0 ? `${Math.floor(b.wwMax / 60)}:${String(b.wwMax % 60).padStart(2, '0')}` : b.wwMax} {t.inMin}</td>
                  <td>{b.napsTypical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="section-sub" style={{ marginTop: 14 }}>{t.disclaimer}</p>
      </section>

      <section className="section">
        <h2>{t.diffTitle}</h2>
        <div className="diff-list">
          {[t.diff1, t.diff2, t.diff3, t.diff4].map((d) => (
            <div className="diff-item" key={d}>
              <span className="chk">✓</span>
              <span>{d}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>{t.guidesTitle}</h2>
        <p className="section-sub">{t.guidesSub}</p>
        <div className="guide-grid">
          {ARTICLES.map((a) => (
            <div className="card3d guide-card" key={a.id} onClick={() => openArticle(a.id, 'landing')} role="button" tabIndex={0}>
              <span className="ic">{a.icon}</span>
              <h3>{a.title[locale] || a.title.ar}</h3>
              <p>{a.excerpt[locale] || a.excerpt.ar}</p>
              <p className="mins" style={{ marginTop: 10 }}>
                {a.mins} {t.minsRead} · {t.read} →
              </p>
            </div>
          ))}
        </div>
        <AdBox t={t} />
      </section>

      <section className="section">
        <h2>{t.scenTitle}</h2>
        <div className="grid3">
          <div className="card3d"><span className="ic">🌅</span><h3>{t.scen1t}</h3><p>{t.scen1d}</p></div>
          <div className="card3d"><span className="ic">😴</span><h3>{t.scen2t}</h3><p>{t.scen2d}</p></div>
          <div className="card3d"><span className="ic">🌃</span><h3>{t.scen3t}</h3><p>{t.scen3d}</p></div>
        </div>
        <div className="faq-list" style={{ maxWidth: 760, margin: '26px auto 0' }}>
          <details><summary>{t.faq1q}</summary><p>{t.faq1a}</p></details>
          <details><summary>{t.faq2q}</summary><p>{t.faq2a}</p></details>
          <details><summary>{t.faq3q}</summary><p>{t.faq3a}</p></details>
          <details><summary>{t.faq4q}</summary><p>{t.faq4a}</p></details>
        </div>
      </section>

      <section className="section">
        <div className="pricing-card">
          <div style={{ fontSize: 34 }}>🌙</div>
          <div className="price">{t.free}</div>
          <h3 style={{ fontSize: 20 }}>{t.pricingTitle}</h3>
          <p style={{ marginTop: 10 }}>{t.pricingSub}</p>
          <span className="premium-tag">⭐ {t.premiumSoon}</span>
          <div style={{ marginTop: 20 }}>
            <button className="btn-primary" onClick={() => go('demo')}>{t.ctaDemo}</button>
          </div>
        </div>
      </section>

      {footer}
    </div>
  )
}

export type { Baby }
