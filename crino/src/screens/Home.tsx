import type { Bootstrap, Match } from '../types'
import { formatDate, formatTime, money, monthShort, relativeTime, todayDay } from '../api'
import { algiersParts } from '../time'
import { Avatar, Button, Card, Empty, SectionTitle, useCountdown } from '../ui/kit'
import { AdSlot } from '../ui/AdSlot'
import { Icon } from '../ui/Icon'
import { InstallHelp } from '../ui/InstallHelp'
import { useT } from '../i18n'

export function nextMatch(matches: Match[]) {
  const now = Date.now() - 2 * 3600_000
  return [...matches]
    .filter((match) => new Date(match.startsAt).getTime() >= now && match.status !== 'cancelled')
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0]
}

export default function Home({
  data,
  onOpenMatch,
  onNavigate,
  onBook,
  onCancel,
  busy,
}: {
  data: Bootstrap
  onOpenMatch: (id: string) => void
  onNavigate: (view: 'matches' | 'money' | 'manage' | 'profile' | 'notifications') => void
  onBook: (id: string) => void
  onCancel: (id: string) => void
  busy: string | null
}) {
  const t = useT()
  const { me } = data
  const manager = me.role !== 'player'
  const match = nextMatch(data.matches)
  const booking = match?.bookings.find((entry) => entry.userId === me.id)
  const confirmed = match ? match.bookings.filter((entry) => entry.state === 'confirmed').length : 0
  const waitlist = match ? match.bookings.filter((entry) => entry.state === 'waitlist').length : 0
  const spots = match ? Math.max(match.maxPlayers - confirmed, 0) : 0
  const countdown = useCountdown(match?.startsAt)

  const unpaid = data.subscriptions
    .filter((subscription) => subscription.gate)
    .map((subscription) => {
      const payment = data.payments.find(
        (entry) => entry.subscriptionId === subscription.id && entry.userId === me.id
      )
      return { subscription, paid: payment?.paid ?? false }
    })
    .filter((entry) => !entry.paid)

  const nowDay = todayDay()
  const blockedNow = unpaid.some(
    (entry) => entry.subscription.period === 'once' || nowDay > entry.subscription.dueDay
  )

  const unread = data.notifications.filter((notice) => !notice.read).length

  return (
    <div className="screen">
      <header className="topbar">
        <div className="who">
          <Avatar name={me.name} size={44} ring />
          <div>
            <span className="eyebrow">{t('home.greeting')}</span>
            <h1>{me.name.split(' ')[0]}</h1>
          </div>
        </div>
        <button
          className="icon-btn bell"
          onClick={() => onNavigate('notifications')}
          aria-label={t('app.nav.notifications')}
        >
          <Icon name="bell" />
          {unread > 0 ? <span className="dot">{unread > 9 ? '9+' : unread}</span> : null}
        </button>
      </header>

      <InstallHelp />

      {unpaid.length > 0 && !manager ? (
        <button className="alert-card" onClick={() => onNavigate('money')}>
          <span className="alert-icon">
            <Icon name="wallet" />
          </span>
          <span className="alert-text">
            <strong>{blockedNow ? t('home.blockedTitle') : t('home.unpaidTitle')}</strong>
            <small>
              {t('home.unpaidBody', {
                names: unpaid.map((entry) => entry.subscription.name).join(t('common.and')),
              })}
              {unpaid[0].subscription.amount > 0 ? ` — ${money(unpaid[0].subscription.amount)}` : ''}
              {!blockedNow ? t('home.deadlineSuffix', { day: unpaid[0].subscription.dueDay }) : ''}
            </small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      ) : null}

      {match ? (
        <article className="hero" onClick={() => onOpenMatch(match.id)}>
          <div className="pitch" aria-hidden="true" />
          <div className="hero-head">
            <span className={`chip ${match.status === 'open' ? 'chip-live' : 'chip-muted'}`}>
              {match.status === 'open'
                ? t('home.status.open')
                : match.status === 'closed'
                  ? t('home.status.closed')
                  : t('home.status.cancelled')}
            </span>
            <span className="hero-count">
              <Icon name="clock" size={14} />
              {countdown.label}
            </span>
          </div>

          <h2>{formatDate(match.startsAt)}</h2>
          <div className="hero-meta">
            <span>
              <Icon name="clock" size={15} /> {formatTime(match.startsAt)}
            </span>
            {match.venue ? (
              <span>
                <Icon name="pin" size={15} /> {match.venue}
              </span>
            ) : null}
          </div>

          <div className="capacity">
            <div className="capacity-row">
              <span>{t('home.playerCount', { c: confirmed, m: match.maxPlayers })}</span>
              <span className={spots === 0 ? 'text-danger' : 'text-lime'}>
                {spots === 0 ? t('home.full') : t('home.spotsLeft', { n: spots })}
              </span>
            </div>
            <div className="bar">
              <span style={{ width: `${Math.min((confirmed / match.maxPlayers) * 100, 100)}%` }} />
            </div>
          </div>

          <div className="hero-foot">
            <div className="avatar-stack">
              {match.bookings
                .filter((entry) => entry.state === 'confirmed')
                .slice(0, 5)
                .map((entry) => (
                  <Avatar key={entry.userId} name={entry.name} size={32} />
                ))}
              {waitlist > 0 ? <span className="stack-more">+{waitlist}</span> : null}
            </div>

            {booking ? (
              <div className="hero-actions" onClick={(event) => event.stopPropagation()}>
                <span className={`status-tag ${booking.state === 'confirmed' ? 'ok' : 'wait'}`}>
                  {booking.state === 'confirmed' ? t('home.booked') : t('home.waitlist')}
                </span>
                <button className="link-danger" onClick={() => onCancel(match.id)} disabled={busy === match.id}>
                  {t('common.cancel')}
                </button>
              </div>
            ) : (
              <div onClick={(event) => event.stopPropagation()}>
                <Button
                  size="sm"
                  icon={spots === 0 ? 'users' : 'check'}
                  onClick={() => onBook(match.id)}
                  loading={busy === match.id}
                  disabled={match.status !== 'open'}
                >
                  {spots === 0 ? t('home.joinWaitlist') : t('home.book')}
                </Button>
              </div>
            )}
          </div>
        </article>
      ) : (
        <Card>
          <Empty
            title={t('home.emptyTitle')}
            body={manager ? t('home.emptyManager') : t('home.emptyPlayer')}
          />
          {manager ? (
            <Button icon="plus" full onClick={() => onNavigate('manage')}>
              {t('home.scheduleMatch')}
            </Button>
          ) : null}
        </Card>
      )}

      {manager ? (
        <div className="quick-grid">
          <button className="quick" onClick={() => onNavigate('manage')}>
            <span className="quick-icon lime">
              <Icon name="plus" />
            </span>
            <strong>{t('home.quickNewMatch')}</strong>
            <small>{t('home.quickNewMatchSub')}</small>
          </button>
          <button className="quick" onClick={() => onNavigate('manage')}>
            <span className="quick-icon blue">
              <Icon name="users" />
            </span>
            <strong>{t('home.quickAddPlayer')}</strong>
            <small>{t('home.quickAddPlayerSub')}</small>
          </button>
          <button className="quick" onClick={() => onNavigate('money')}>
            <span className="quick-icon gold">
              <Icon name="wallet" />
            </span>
            <strong>{t('home.quickSubs')}</strong>
            <small>{t('home.quickSubsSub')}</small>
          </button>
        </div>
      ) : null}

      <SectionTitle
        action={
          <button className="link" onClick={() => onNavigate('matches')}>
            {t('common.all')} <Icon name="chevron" size={14} />
          </button>
        }
      >
        {t('home.matches')}
      </SectionTitle>

      <div className="mini-list">
        {data.matches.slice(0, 3).map((item) => {
          const booked = item.bookings.filter((entry) => entry.state === 'confirmed').length
          const day = algiersParts(item.startsAt).day
          return (
            <button key={item.id} className="mini-match" onClick={() => onOpenMatch(item.id)}>
              <span className="date-block">
                <strong>{day}</strong>
                <small>{monthShort(item.startsAt)}</small>
              </span>
              <span className="mini-body">
                <strong>{formatDate(item.startsAt)}</strong>
                <small>
                  {t('home.matchMeta', {
                    time: formatTime(item.startsAt),
                    booked,
                    max: item.maxPlayers,
                  })}
                  {item.venue ? ` · ${item.venue}` : ''}
                </small>
              </span>
              <Icon name="chevron" size={16} />
            </button>
          )
        })}
        {data.matches.length === 0 ? <p className="muted small">{t('home.noMatches')}</p> : null}
      </div>

      <AdSlot slot="home" />

      <SectionTitle>{t('home.latestNotices')}</SectionTitle>
      <div className="notice-list">
        {data.notifications.slice(0, 3).map((notice) => (
          <button key={notice.id} className="notice-row" onClick={() => onNavigate('notifications')}>
            <span className={`notice-icon ${notice.read ? 'muted' : ''}`}>
              <Icon name="bell" size={16} />
            </span>
            <span>
              <strong>{notice.title}</strong>
              <small>
                {notice.body} · {relativeTime(notice.createdAt)}
              </small>
            </span>
          </button>
        ))}
        {data.notifications.length === 0 ? <p className="muted small">{t('home.noNotices')}</p> : null}
      </div>
    </div>
  )
}
