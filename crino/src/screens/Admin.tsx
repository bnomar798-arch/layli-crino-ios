import { useCallback, useEffect, useMemo, useState } from 'react'
import type { AdminAd, AdminOverview, AdminTicket, AdminUser, AdminUserDetail, AdSlotKey, Bootstrap } from '../types'
import { api, avatarHue, formatDateTime, initials, relativeTime } from '../api'
import { useI18n } from '../i18n'
import { Icon } from '../ui/Icon'
import '../admin.css'

type Tab = 'overview' | 'users' | 'live' | 'support' | 'ads'

const AD_SLOTS: AdSlotKey[] = ['home', 'matches', 'match', 'money', 'manage', 'profile', 'notices']

const TABS: { key: Tab; icon: string }[] = [
  { key: 'overview', icon: 'home' },
  { key: 'users', icon: 'users' },
  { key: 'live', icon: 'clock' },
  { key: 'support', icon: 'bell' },
  { key: 'ads', icon: 'spark' },
]

function MiniAvatar({ name, size = 34 }: { name: string; size?: number }) {
  const hue = avatarHue(name)
  return (
    <span
      className="adx-avatar"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        background: `linear-gradient(150deg, hsl(${hue} 58% 30%), hsl(${(hue + 40) % 360} 62% 16%))`,
      }}
    >
      {initials(name)}
    </span>
  )
}

function Stat({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: 'live' | 'warn' }) {
  return (
    <div className={`adx-stat${tone ? ` adx-stat-${tone}` : ''}`}>
      <span className="adx-stat-label">{label}</span>
      <strong className="adx-stat-value">{value}</strong>
      {note ? <span className="adx-stat-note">{note}</span> : null}
    </div>
  )
}

export default function Admin({
  data,
  onBack,
  onLogout,
}: {
  data: Bootstrap
  onBack: () => void
  onLogout: () => void
}) {
  const { t, locale } = useI18n()
  const isAdmin = Boolean(data.me.isAdmin)

  const [tab, setTab] = useState<Tab>('overview')
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [tickets, setTickets] = useState<AdminTicket[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [refreshedAt, setRefreshedAt] = useState('')
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<string | null>(null)
  const [detail, setDetail] = useState<AdminUserDetail | null>(null)
  const [notifyText, setNotifyText] = useState('')
  const [activeTicket, setActiveTicket] = useState<string | null>(null)
  const [reply, setReply] = useState('')
  const [busy, setBusy] = useState(false)
  const [toast, setToast] = useState('')
  const [ads, setAds] = useState<AdminAd[]>([])
  const [adTitle, setAdTitle] = useState('')
  const [adImage, setAdImage] = useState('')
  const [adLink, setAdLink] = useState('')
  const [adSlot, setAdSlot] = useState<AdSlotKey>('home')
  const [adsenseClient, setAdsenseClient] = useState('')
  const [adsenseSlots, setAdsenseSlots] = useState<Record<AdSlotKey, string>>({
    home: '',
    matches: '',
    match: '',
    money: '',
    manage: '',
    profile: '',
    notices: '',
  })

  const load = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false)
      return
    }
    try {
      const [nextOverview, nextUsers, nextTickets, nextAds] = await Promise.all([
        api.adminOverview(),
        api.adminUsers(),
        api.adminTickets(),
        api.adminAds(),
      ])
      setOverview(nextOverview)
      setUsers(nextUsers.users)
      setTickets(nextTickets.tickets)
      setAds(nextAds.ads)
      setAdsenseClient(nextAds.adsense?.client || '')
      setAdsenseSlots(
        Object.fromEntries(
          AD_SLOTS.map((key) => [key, nextAds.adsense?.slots?.[key] || ''])
        ) as Record<AdSlotKey, string>
      )
      setError('')
      setRefreshedAt(new Date().toISOString())
    } catch (problem) {
      setError(problem instanceof Error ? problem.message : t('ad.error'))
    } finally {
      setLoading(false)
    }
  }, [isAdmin, t])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (!isAdmin) return
    const timer = window.setInterval(() => load(), 30000)
    return () => window.clearInterval(timer)
  }, [isAdmin, load])

  useEffect(() => {
    if (!selected) {
      setDetail(null)
      return
    }
    let alive = true
    api
      .adminUser(selected)
      .then((value) => {
        if (alive) setDetail(value)
      })
      .catch(() => {
        if (alive) setDetail(null)
      })
    return () => {
      alive = false
    }
  }, [selected])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 2400)
    return () => window.clearTimeout(timer)
  }, [toast])

  const nf = useMemo(() => new Intl.NumberFormat(locale), [locale])

  const fmt = (value: number) => nf.format(Math.round(value || 0))

  const dur = (seconds: number) => {
    const total = Math.max(0, Math.round(seconds || 0))
    if (total < 60) return `${fmt(total)} ${t('ad.unit.s')}`
    const minutes = Math.round(total / 60)
    if (minutes < 60) return `${fmt(minutes)} ${t('ad.unit.m')}`
    const hours = Math.floor(minutes / 60)
    const rest = minutes % 60
    return rest ? `${fmt(hours)} ${t('ad.unit.h')} ${fmt(rest)} ${t('ad.unit.m')}` : `${fmt(hours)} ${t('ad.unit.h')}`
  }

  const countryName = (code: string) => {
    if (!code) return t('ad.unknown')
    try {
      const names = (Intl as unknown as {
        DisplayNames?: new (locales: string[], options: { type: string }) => { of: (value: string) => string | undefined }
      }).DisplayNames
      if (!names) return code
      return new names([locale], { type: 'region' }).of(code) || code
    } catch {
      return code
    }
  }

  const flag = (code: string) => {
    if (!/^[A-Z]{2}$/.test(code)) return '🌍'
    return String.fromCodePoint(...code.split('').map((letter) => 0x1f1e6 + letter.charCodeAt(0) - 65))
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    if (!needle) return users
    return users.filter((user) =>
      [user.name, user.code, user.ip, user.country, user.city, user.region].join(' ').toLowerCase().includes(needle)
    )
  }, [query, users])

  const onlineUsers = users.filter((user) => user.online)
  const totals = overview?.totals
  const daily = overview?.daily || []
  const hourly = overview?.hourly || []
  const countries = overview?.countries || []
  const devices = overview?.devices || { mobile: 0, tablet: 0, desktop: 0, unknown: 0 }
  const devicesTotal = devices.mobile + devices.tablet + devices.desktop + devices.unknown

  const dailyMax = Math.max(1, ...daily.map((entry) => entry.seconds))
  const hourlyMax = Math.max(1, ...hourly.map((entry) => entry.seconds))
  const countryMax = Math.max(1, ...countries.map((entry) => entry.users))

  const userById = (id: string) => users.find((user) => user.id === id)
  const ticket = tickets.find((entry) => entry.id === activeTicket) || null

  const sendNotify = async () => {
    if (!selected || !notifyText.trim()) return
    setBusy(true)
    try {
      await api.notify({ userId: selected, title: t('ad.notifyTitle'), body: notifyText.trim() })
      setNotifyText('')
      setToast(t('ad.detail.sent'))
    } catch {
      setToast(t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  const sendReply = async () => {
    if (!ticket || !reply.trim()) return
    setBusy(true)
    try {
      await api.adminReply(ticket.id, reply.trim())
      setReply('')
      setToast(t('ad.support.sent'))
      await load()
    } catch {
      setToast(t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  const toggleTicket = async (entry: AdminTicket) => {
    setBusy(true)
    try {
      await api.adminTicketStatus(entry.id, entry.status === 'open' ? 'closed' : 'open')
      await load()
    } catch {
      setToast(t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  const openTicketFor = (userId: string) => {
    const found = tickets.find((entry) => entry.userId === userId && entry.status === 'open')
    if (found) {
      setActiveTicket(found.id)
      setTab('support')
      setSelected(null)
    }
  }

  const createAd = async () => {
    setBusy(true)
    try {
      await api.adminAdCreate({
        title: adTitle.trim(),
        image: adImage.trim(),
        link: adLink.trim(),
        slot: adSlot,
      })
      setAdTitle('')
      setAdImage('')
      setAdLink('')
      setToast(t('ad.ads.added'))
      await load()
    } catch (problem) {
      setToast(problem instanceof Error ? problem.message : t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  const saveAdsense = async () => {
    setBusy(true)
    try {
      const saved = await api.adminAdsenseSave({
        client: adsenseClient.trim(),
        slots: Object.fromEntries(
          AD_SLOTS.map((key) => [key, (adsenseSlots[key] || '').trim()])
        ) as Record<AdSlotKey, string>,
      })
      setAdsenseClient(saved.adsense.client)
      setToast(t('ad.ads.adsenseSaved'))
      await load()
    } catch (problem) {
      setToast(problem instanceof Error ? problem.message : t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  const toggleAd = async (entry: AdminAd) => {
    setBusy(true)
    try {
      await api.adminAdStatus(entry.id, !entry.active)
      await load()
    } catch {
      setToast(t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  const removeAd = async (entry: AdminAd) => {
    setBusy(true)
    try {
      await api.adminAdDelete(entry.id)
      setToast(t('ad.ads.removed'))
      await load()
    } catch {
      setToast(t('ad.error'))
    } finally {
      setBusy(false)
    }
  }

  if (!isAdmin) {
    return (
      <div className="adx">
        <div className="adx-glow" aria-hidden="true" />
        <div className="adx-denied">
          <span className="adx-mark big" />
          <h1>{t('ad.console')}</h1>
          <p>{t('ad.onlyOwner')}</p>
          <button className="adx-btn" onClick={onBack}>
            {t('ad.back')}
          </button>
        </div>
      </div>
    )
  }

  const tabTitle: Record<Tab, string> = {
    overview: t('ad.nav.overview'),
    users: t('ad.nav.users'),
    support: t('ad.nav.support'),
    live: t('ad.nav.live'),
    ads: t('ad.nav.ads'),
  }
  const tabSub: Record<Tab, string> = {
    overview: t('ad.sub.overview'),
    users: t('ad.sub.users'),
    support: t('ad.sub.support'),
    live: t('ad.sub.live'),
    ads: t('ad.sub.ads'),
  }

  return (
    <div className="adx">
      <div className="adx-glow" aria-hidden="true" />

      <aside className="adx-dock">
        <div className="adx-brand">
          <span className="adx-mark" />
          <span className="adx-brand-text">
            <strong>crino</strong>
            <small>{t('ad.console')}</small>
          </span>
        </div>

        <nav className="adx-nav">
          {TABS.map((entry) => (
            <button
              key={entry.key}
              className={`adx-nav-item${tab === entry.key ? ' active' : ''}`}
              onClick={() => setTab(entry.key)}
            >
              <Icon name={entry.icon} size={18} />
              <span>{tabTitle[entry.key]}</span>
              {entry.key === 'support' && totals && totals.tickets > 0 ? (
                <em className="adx-badge">{totals.tickets}</em>
              ) : null}
              {entry.key === 'live' ? <em className="adx-badge live">{overview ? totals?.online ?? 0 : 0}</em> : null}
            </button>
          ))}
        </nav>

        <div className="adx-dock-foot">
          <div className="adx-me">
            <MiniAvatar name={data.me.name} size={30} />
            <span>
              <strong>{data.me.name}</strong>
              <small>{t('profile.role.owner')}</small>
            </span>
          </div>
          <button className="adx-link" onClick={onBack}>
            <Icon name="back" size={15} /> {t('ad.back')}
          </button>
          <button className="adx-link" onClick={onLogout}>
            <Icon name="logout" size={15} /> {t('profile.logout')}
          </button>
        </div>
      </aside>

      <main className="adx-main">
        <header className="adx-top">
          <div>
            <h1>{tabTitle[tab]}</h1>
            <p>{tabSub[tab]}</p>
          </div>
          <div className="adx-top-tools">
            <span className="adx-pulse">
              <i /> {t('ad.online')}: {fmt(totals?.online || 0)}
            </span>
            {refreshedAt ? <span className="adx-stamp">{relativeTime(refreshedAt)}</span> : null}
            <a className="adx-btn ghost" href={api.adminExport()}>
              <Icon name="send" size={15} /> {t('ad.export')}
            </a>
            <button className="adx-btn" onClick={() => load()} disabled={busy}>
              <Icon name="spark" size={15} /> {t('ad.reload')}
            </button>
          </div>
        </header>

        {error ? <div className="adx-error">{error}</div> : null}
        {loading && !overview ? <div className="adx-skeleton" /> : null}

        {tab === 'overview' && overview ? (
          <>
            <section className="adx-stats">
              <Stat label={t('ad.stat.users')} value={fmt(overview.totals.users)} note={t('ad.stat.usersNote')} />
              <Stat
                label={t('ad.stat.online')}
                value={fmt(overview.totals.online)}
                note={t('ad.stat.onlineNote')}
                tone="live"
              />
              <Stat
                label={t('ad.stat.today')}
                value={dur(overview.totals.todaySeconds)}
                note={t('ad.stat.todayNote')}
              />
              <Stat label={t('ad.stat.hours')} value={dur(overview.totals.seconds)} note={t('ad.stat.hoursNote')} />
              <Stat
                label={t('ad.stat.tickets')}
                value={fmt(overview.totals.tickets)}
                note={t('ad.stat.ticketsNote')}
                tone={overview.totals.tickets ? 'warn' : undefined}
              />
            </section>

            <section className="adx-grid two">
              <div className="adx-card">
                <div className="adx-card-head">
                  <h2>{t('ad.chart.daily')}</h2>
                  <span>{fmt(overview.totals.active24)} · {t('ad.stat.onlineNote')}</span>
                </div>
                <div className="adx-bars">
                  {daily.map((entry) => (
                    <div className="adx-bar-wrap" key={entry.day} title={`${entry.day} · ${dur(entry.seconds)}`}>
                      <div
                        className="adx-bar"
                        style={{ height: `${Math.max(3, Math.round((entry.seconds / dailyMax) * 100))}%` }}
                      />
                      <small>{entry.day.slice(8)}</small>
                    </div>
                  ))}
                  {daily.length === 0 ? <p className="adx-empty">{t('ad.empty')}</p> : null}
                </div>
              </div>

              <div className="adx-card">
                <div className="adx-card-head">
                  <h2>{t('ad.chart.hourly')}</h2>
                  <span>{overview.day}</span>
                </div>
                <div className="adx-bars tall">
                  {Array.from({ length: 24 }, (_, hour) => {
                    const entry = hourly.find((row) => row.hour === hour)
                    const seconds = entry ? entry.seconds : 0
                    return (
                      <div className="adx-bar-wrap" key={hour} title={`${hour}:00 · ${dur(seconds)}`}>
                        <div
                          className="adx-bar soft"
                          style={{ height: `${Math.max(2, Math.round((seconds / hourlyMax) * 100))}%` }}
                        />
                        {hour % 6 === 0 ? <small>{hour}</small> : <small />}
                      </div>
                    )
                  })}
                </div>
              </div>
            </section>

            <section className="adx-grid two">
              <div className="adx-card">
                <div className="adx-card-head">
                  <h2>{t('ad.geo.title')}</h2>
                  <span>{t('ad.geo.sub')}</span>
                </div>
                <ul className="adx-list">
                  {countries.map((entry) => (
                    <li key={entry.code || 'unknown'}>
                      <span className="adx-flag">{flag(entry.code)}</span>
                      <div className="adx-list-body">
                        <div className="adx-list-line">
                          <strong>{countryName(entry.code)}</strong>
                          <span>{fmt(entry.users)}</span>
                        </div>
                        <div className="adx-track">
                          <i style={{ width: `${Math.max(6, Math.round((entry.users / countryMax) * 100))}%` }} />
                        </div>
                      </div>
                      <small>{dur(entry.seconds)}</small>
                    </li>
                  ))}
                  {countries.length === 0 ? <p className="adx-empty">{t('ad.geo.empty')}</p> : null}
                </ul>
              </div>

              <div className="adx-card">
                <div className="adx-card-head">
                  <h2>{t('ad.devices.title')}</h2>
                  <span>{fmt(devicesTotal)}</span>
                </div>
                <ul className="adx-list">
                  {(
                    [
                      { key: 'mobile', value: devices.mobile },
                      { key: 'desktop', value: devices.desktop },
                      { key: 'tablet', value: devices.tablet },
                      { key: 'unknown', value: devices.unknown },
                    ] as const
                  ).map((entry) => (
                    <li key={entry.key}>
                      <span className="adx-flag">
                        <Icon name={entry.key === 'desktop' ? 'shield' : 'ball'} size={16} />
                      </span>
                      <div className="adx-list-body">
                        <div className="adx-list-line">
                          <strong>{t(`ad.devices.${entry.key}`)}</strong>
                          <span>{fmt(entry.value)}</span>
                        </div>
                        <div className="adx-track">
                          <i
                            style={{
                              width: `${Math.max(2, Math.round((entry.value / Math.max(1, devicesTotal)) * 100))}%`,
                            }}
                          />
                        </div>
                      </div>
                      <small>{fmt(Math.round((entry.value / Math.max(1, devicesTotal)) * 100))}%</small>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            <section className="adx-grid two">
              <div className="adx-card">
                <div className="adx-card-head">
                  <h2>{t('ad.top.title')}</h2>
                  <span>{t('ad.stat.hoursNote')}</span>
                </div>
                <ul className="adx-people">
                  {overview.top.map((entry) => (
                    <li key={entry.id}>
                      <MiniAvatar name={entry.name} />
                      <div>
                        <strong>{entry.name}</strong>
                        <small>
                          {flag(entry.country)} {countryName(entry.country)}
                        </small>
                      </div>
                      <b>{dur(entry.seconds)}</b>
                    </li>
                  ))}
                  {overview.top.length === 0 ? <p className="adx-empty">{t('ad.empty')}</p> : null}
                </ul>
              </div>

              <div className="adx-card">
                <div className="adx-card-head">
                  <h2>{t('ad.newest.title')}</h2>
                  <span>{fmt(overview.totals.matches)} · {t('ad.matches')}</span>
                </div>
                <ul className="adx-people">
                  {overview.newest.map((entry) => (
                    <li key={entry.id}>
                      <MiniAvatar name={entry.name} />
                      <div>
                        <strong>{entry.name}</strong>
                        <small>
                          {entry.code} · {t(`profile.role.${entry.role}`)}
                        </small>
                      </div>
                      <b>{relativeTime(entry.createdAt)}</b>
                    </li>
                  ))}
                  {overview.newest.length === 0 ? <p className="adx-empty">{t('ad.empty')}</p> : null}
                </ul>
              </div>
            </section>
          </>
        ) : null}

        {tab === 'users' ? (
          <>
            <div className="adx-search">
              <Icon name="spark" size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('ad.users.search')}
                aria-label={t('ad.users.search')}
              />
              <span>{fmt(filtered.length)}</span>
            </div>

            <div className="adx-table">
              <div className="adx-tr head">
                <span>{t('ad.col.user')}</span>
                <span>{t('ad.col.status')}</span>
                <span>{t('ad.col.country')}</span>
                <span>{t('ad.col.ip')}</span>
                <span>{t('ad.col.time')}</span>
                <span>{t('ad.col.lastSeen')}</span>
              </div>
              {filtered.map((user) => (
                <button
                  key={user.id}
                  className={`adx-tr${selected === user.id ? ' active' : ''}`}
                  onClick={() => setSelected(user.id)}
                >
                  <span className="adx-user-cell">
                    <MiniAvatar name={user.name} />
                    <span>
                      <strong>{user.name}</strong>
                      <small>
                        {user.code} · {t(`profile.role.${user.role}`)}
                      </small>
                    </span>
                    {user.openTickets ? <em className="adx-badge warn">{user.openTickets}</em> : null}
                  </span>
                  <span className="adx-state">
                    <i className={`adx-dot${user.online ? ' on' : ''}`} />
                    {user.online ? t('ad.online') : t('ad.offline')}
                  </span>
                  <span className="adx-country">
                    {flag(user.country)} {countryName(user.country)}
                    {user.city ? <small>{user.city}</small> : null}
                  </span>
                  <code>{user.ip || '—'}</code>
                  <span>{dur(user.seconds)}</span>
                  <span>{user.lastSeen ? relativeTime(user.lastSeen) : t('ad.never')}</span>
                </button>
              ))}
              {filtered.length === 0 ? <p className="adx-empty">{t('ad.users.empty')}</p> : null}
            </div>
          </>
        ) : null}

        {tab === 'live' ? (
          <section className="adx-live-grid">
            {onlineUsers.map((user) => (
              <button className="adx-live-card" key={user.id} onClick={() => setSelected(user.id)}>
                <div className="adx-live-head">
                  <MiniAvatar name={user.name} size={40} />
                  <span>
                    <strong>{user.name}</strong>
                    <small>
                      {flag(user.country)} {countryName(user.country)}
                      {user.city ? ` · ${user.city}` : ''}
                    </small>
                  </span>
                  <i className="adx-dot on" />
                </div>
                <div className="adx-live-meta">
                  <span>
                    <b>{dur(user.seconds)}</b>
                    {t('ad.col.time')}
                  </span>
                  <span>
                    <b>{fmt(user.sessions)}</b>
                    {t('ad.col.sessions')}
                  </span>
                  <span>
                    <b>{user.ip || '—'}</b>
                    {t('ad.col.ip')}
                  </span>
                </div>
                <small className="adx-live-foot">
                  {t('ad.col.lastSeen')}: {user.lastSeen ? relativeTime(user.lastSeen) : '—'}
                </small>
              </button>
            ))}
            {onlineUsers.length === 0 ? <p className="adx-empty">{t('ad.live.empty')}</p> : null}
          </section>
        ) : null}

        {tab === 'support' ? (
          <div className="adx-support">
            <div className="adx-card adx-tickets">
              {tickets.map((entry) => (
                <button
                  key={entry.id}
                  className={`adx-ticket${activeTicket === entry.id ? ' active' : ''}`}
                  onClick={() => setActiveTicket(entry.id)}
                >
                  <span className={`adx-dot${entry.status === 'open' ? ' on' : ''}`} />
                  <span>
                    <strong>{entry.subject}</strong>
                    <small>
                      {entry.userName} · {relativeTime(entry.updatedAt)}
                    </small>
                  </span>
                  {entry.status === 'open' ? <em className="adx-badge warn">!</em> : null}
                </button>
              ))}
              {tickets.length === 0 ? <p className="adx-empty">{t('ad.support.empty')}</p> : null}
            </div>

            <div className="adx-card adx-thread">
              {ticket ? (
                <>
                  <div className="adx-card-head">
                    <div>
                      <h2>{ticket.subject}</h2>
                      <span>
                        {ticket.userName} · {formatDateTime(ticket.createdAt)}
                      </span>
                    </div>
                    <span className={`adx-chip${ticket.status === 'open' ? ' warn' : ''}`}>
                      {ticket.status === 'open' ? t('ad.support.open') : t('ad.support.closed')}
                    </span>
                  </div>

                  <div className="adx-msgs">
                    {ticket.messages.map((message) => (
                      <div key={message.id} className={`adx-msg${message.fromAdmin ? ' mine' : ''}`}>
                        <span>
                          {message.fromAdmin ? t('ad.support.team') : ticket.userName} ·{' '}
                          {formatDateTime(message.createdAt)}
                        </span>
                        <p>{message.body}</p>
                      </div>
                    ))}
                  </div>

                  <div className="adx-reply">
                    <textarea
                      rows={3}
                      value={reply}
                      onChange={(event) => setReply(event.target.value)}
                      placeholder={t('ad.support.placeholder')}
                    />
                    <div className="adx-reply-actions">
                      <button className="adx-btn" disabled={busy || !reply.trim()} onClick={sendReply}>
                        <Icon name="send" size={15} /> {t('ad.support.send')}
                      </button>
                      <button className="adx-btn ghost" disabled={busy} onClick={() => toggleTicket(ticket)}>
                        {ticket.status === 'open' ? t('ad.support.markClosed') : t('ad.support.markOpen')}
                      </button>
                      <button className="adx-btn ghost" onClick={() => openTicketFor(ticket.userId)}>
                        <Icon name="user" size={15} /> {ticket.userName}
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <p className="adx-empty">{t('ad.support.select')}</p>
              )}
            </div>
          </div>
        ) : null}

        {tab === 'ads' ? (
          <div className="adx-ads">
            <div className="adx-card">
              <div className="adx-card-head">
                <h2>{t('ad.ads.newTitle')}</h2>
                <span>{t('ad.ads.formHint')}</span>
              </div>
              <div className="adx-fields">
                <label>
                  <small>{t('ad.ads.title')}</small>
                  <input
                    value={adTitle}
                    onChange={(event) => setAdTitle(event.target.value)}
                    placeholder={t('ad.ads.titlePh')}
                    maxLength={80}
                  />
                </label>
                <label>
                  <small>{t('ad.ads.slot')}</small>
                  <select
                    value={adSlot}
                    onChange={(event) => setAdSlot(event.target.value as AdSlotKey)}
                  >
                    {AD_SLOTS.map((key) => (
                      <option key={key} value={key}>
                        {t(`ad.ads.slot.${key}`)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <small>{t('ad.ads.image')}</small>
                  <input
                    value={adImage}
                    onChange={(event) => setAdImage(event.target.value)}
                    placeholder="https://…"
                    dir="ltr"
                    inputMode="url"
                  />
                </label>
                <label>
                  <small>{t('ad.ads.link')}</small>
                  <input
                    value={adLink}
                    onChange={(event) => setAdLink(event.target.value)}
                    placeholder="https://…"
                    dir="ltr"
                    inputMode="url"
                  />
                </label>
              </div>
              <div className="adx-reply-actions">
                <button
                  className="adx-btn"
                  disabled={busy || !adTitle.trim() || !adImage.trim() || !adLink.trim()}
                  onClick={createAd}
                >
                  <Icon name="plus" size={15} /> {t('ad.ads.add')}
                </button>
              </div>
            </div>

            <div className="adx-card">
              <div className="adx-card-head">
                <h2>{t('ad.nav.ads')}</h2>
                <span>{fmt(ads.length)}</span>
              </div>
              <ul className="adx-ad-list">
                {ads.map((ad) => (
                  <li key={ad.id} className={ad.active ? 'on' : 'off'}>
                    <img src={ad.imageUrl} alt="" loading="lazy" />
                    <div className="adx-ad-body">
                      <strong>{ad.title}</strong>
                      <small>
                        {t(`ad.ads.slot.${ad.slot}`)} · {ad.active ? t('ad.ads.active') : t('ad.ads.paused')}
                      </small>
                      <div className="adx-ad-stats">
                        <span>
                          <b>{fmt(ad.impressions)}</b> {t('ad.ads.impressions')}
                        </span>
                        <span>
                          <b>{fmt(ad.clicks)}</b> {t('ad.ads.clicks')}
                        </span>
                        <span>
                          <b>{fmt(ad.impressions ? (ad.clicks / ad.impressions) * 100 : 0)}%</b>{' '}
                          {t('ad.ads.ctr')}
                        </span>
                      </div>
                    </div>
                    <div className="adx-ad-tools">
                      <button className="adx-btn ghost" disabled={busy} onClick={() => toggleAd(ad)}>
                        {ad.active ? t('ad.ads.off') : t('ad.ads.on')}
                      </button>
                      <button
                        className="adx-icon-btn"
                        disabled={busy}
                        onClick={() => removeAd(ad)}
                        aria-label={t('ad.ads.delete')}
                      >
                        <Icon name="trash" size={16} />
                      </button>
                    </div>
                  </li>
                ))}
                {ads.length === 0 ? <p className="adx-empty">{t('ad.ads.empty')}</p> : null}
              </ul>
            </div>

            <div className="adx-card">
              <div className="adx-card-head">
                <h2>{t('ad.ads.adsenseTitle')}</h2>
                <span>{t('ad.ads.adsenseHint')}</span>
              </div>
              <div className="adx-fields">
                <label>
                  <small>{t('ad.ads.adsenseClient')}</small>
                  <input
                    value={adsenseClient}
                    onChange={(event) => setAdsenseClient(event.target.value)}
                    placeholder="ca-pub-0000000000000000"
                    dir="ltr"
                  />
                </label>
                {AD_SLOTS.map((key) => (
                  <label key={key}>
                    <small>{t(`ad.ads.slot.${key}`)}</small>
                    <input
                      value={adsenseSlots[key]}
                      onChange={(event) =>
                        setAdsenseSlots((current) => ({ ...current, [key]: event.target.value }))
                      }
                      placeholder={t('ad.ads.adsenseSlotPh')}
                      dir="ltr"
                      inputMode="numeric"
                    />
                  </label>
                ))}
              </div>
              <div className="adx-reply-actions">
                <button className="adx-btn" disabled={busy} onClick={saveAdsense}>
                  <Icon name="check" size={15} /> {t('ad.ads.adsenseSave')}
                </button>
                <small className="adx-ad-note">{t('ad.ads.adsenseWarn')}</small>
              </div>
            </div>
          </div>
        ) : null}
      </main>

      {selected && detail ? (
        <div className="adx-sheet-wrap" role="dialog" aria-modal="true">
          <div className="adx-sheet-backdrop" onClick={() => setSelected(null)} />
          <div className="adx-sheet">
            <header className="adx-sheet-head">
              <MiniAvatar name={detail.user.name} size={44} />
              <div>
                <h3>{detail.user.name}</h3>
                <span>
                  {detail.user.code} · {t(`profile.role.${detail.user.role}`)}
                </span>
              </div>
              <button className="adx-icon-btn" onClick={() => setSelected(null)} aria-label={t('ad.detail.close')}>
                <Icon name="x" size={18} />
              </button>
            </header>

            <div className="adx-sheet-body">
              <div className="adx-kv">
                <div>
                  <small>{t('ad.col.status')}</small>
                  <strong>
                    <i className={`adx-dot${detail.presence.online ? ' on' : ''}`} />
                    {detail.presence.online ? t('ad.online') : t('ad.offline')}
                  </strong>
                </div>
                <div>
                  <small>{t('ad.col.time')}</small>
                  <strong>{dur(detail.presence.seconds)}</strong>
                </div>
                <div>
                  <small>{t('ad.detail.sessions')}</small>
                  <strong>{fmt(detail.presence.sessions)}</strong>
                </div>
                <div>
                  <small>{t('ad.col.ip')}</small>
                  <strong>
                    <code>{detail.presence.ip || '—'}</code>
                  </strong>
                </div>
                <div>
                  <small>{t('ad.col.country')}</small>
                  <strong>
                    {flag(detail.presence.country)} {countryName(detail.presence.country)}
                    {detail.presence.city ? ` · ${detail.presence.city}` : ''}
                  </strong>
                </div>
                <div>
                  <small>{t('ad.detail.device')}</small>
                  <strong>{t(`ad.devices.${detail.presence.device === 'unknown' ? 'unknown' : detail.presence.device}`)}</strong>
                </div>
                <div>
                  <small>{t('ad.detail.firstSeen')}</small>
                  <strong>{detail.presence.firstSeen ? formatDateTime(detail.presence.firstSeen) : '—'}</strong>
                </div>
                <div>
                  <small>{t('ad.detail.lastSeen')}</small>
                  <strong>{detail.presence.lastSeen ? formatDateTime(detail.presence.lastSeen) : '—'}</strong>
                </div>
                <div>
                  <small>{t('ad.detail.bookings')}</small>
                  <strong>
                    {fmt(detail.confirmed)} / {fmt(detail.bookings)}
                  </strong>
                </div>
                <div>
                  <small>{t('ad.col.tickets')}</small>
                  <strong>{fmt(detail.tickets.filter((entry) => entry.status === 'open').length)}</strong>
                </div>
              </div>

              <div className="adx-mini-chart">
                {detail.daily
                  .slice()
                  .reverse()
                  .map((entry) => (
                    <div key={entry.day} title={`${entry.day} · ${dur(entry.seconds)}`}>
                      <i
                        style={{
                          height: `${Math.max(
                            4,
                            Math.round((entry.seconds / Math.max(1, ...detail.daily.map((row) => row.seconds))) * 100)
                          )}%`,
                        }}
                      />
                      <small>{entry.day.slice(8)}</small>
                    </div>
                  ))}
              </div>

              <div className="adx-notify">
                <small>{t('ad.detail.notify')}</small>
                <textarea
                  rows={3}
                  value={notifyText}
                  onChange={(event) => setNotifyText(event.target.value)}
                  placeholder={t('ad.detail.notifyPlaceholder')}
                />
                <div className="adx-reply-actions">
                  <button className="adx-btn" disabled={busy || !notifyText.trim()} onClick={sendNotify}>
                    <Icon name="send" size={15} /> {t('ad.detail.send')}
                  </button>
                  {userById(selected)?.openTickets ? (
                    <button className="adx-btn ghost" onClick={() => openTicketFor(selected)}>
                      <Icon name="bell" size={15} /> {t('ad.nav.support')}
                    </button>
                  ) : null}
                </div>
              </div>

              {detail.tickets.length ? (
                <ul className="adx-ticket-list">
                  {detail.tickets.map((entry) => (
                    <li key={entry.id}>
                      <span className={`adx-dot${entry.status === 'open' ? ' on' : ''}`} />
                      <strong>{entry.subject}</strong>
                      <small>{relativeTime(entry.updatedAt)}</small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="adx-empty">{t('ad.detail.noTickets')}</p>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {toast ? <div className="adx-toast">{toast}</div> : null}
    </div>
  )
}
