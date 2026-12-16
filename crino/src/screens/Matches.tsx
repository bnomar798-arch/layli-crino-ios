import { useState } from 'react'
import type { Bootstrap } from '../types'
import { formatDate, formatTime } from '../api'
import { Segmented, Empty } from '../ui/kit'
import { AdSlot } from '../ui/AdSlot'
import { Icon } from '../ui/Icon'
import { useT } from '../i18n'

export default function Matches({
  data,
  onOpen,
}: {
  data: Bootstrap
  onOpen: (id: string) => void
}) {
  const t = useT()
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')
  const now = Date.now() - 2 * 3600_000
  const upcoming = data.matches
    .filter((match) => new Date(match.startsAt).getTime() >= now)
    .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())
  const past = data.matches
    .filter((match) => new Date(match.startsAt).getTime() < now)
    .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime())
  const list = tab === 'upcoming' ? upcoming : past

  return (
    <div className="screen">
      <header className="page-head">
        <h1>{t('matches.title')}</h1>
        <p>{t('matches.subtitle')}</p>
      </header>

      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'upcoming', label: t('matches.upcoming', { count: upcoming.length }) },
          { value: 'past', label: t('matches.past', { count: past.length }) },
        ]}
      />

      <div className="match-list">
        {list.map((match) => {
          const confirmed = match.bookings.filter((entry) => entry.state === 'confirmed').length
          const mine = match.bookings.find((entry) => entry.userId === data.me.id)
          const full = confirmed >= match.maxPlayers
          return (
            <button key={match.id} className="match-card" onClick={() => onOpen(match.id)}>
              <div className="match-card-top">
                <span className={`chip ${match.status === 'open' ? 'chip-live' : 'chip-muted'}`}>
                  {match.status === 'cancelled'
                    ? t('matches.status.cancelled')
                    : match.status === 'closed'
                      ? t('matches.status.closed')
                      : full
                        ? t('matches.status.full')
                        : t('matches.status.open')}
                </span>
                {mine ? (
                  <span className={`chip ${mine.state === 'confirmed' ? 'chip-ok' : 'chip-wait'}`}>
                    {mine.state === 'confirmed' ? t('matches.chip.booked') : t('matches.chip.waitlist')}
                  </span>
                ) : null}
              </div>

              <strong className="match-date">{formatDate(match.startsAt)}</strong>
              <div className="match-meta">
                <span>
                  <Icon name="clock" size={14} /> {formatTime(match.startsAt)}
                </span>
                {match.venue ? (
                  <span>
                    <Icon name="pin" size={14} /> {match.venue}
                  </span>
                ) : null}
              </div>

              {match.scoreA !== null && match.scoreB !== null ? (
                <div className="match-card-score">
                  <span>{t('matches.teamA')}</span>
                  <strong>
                    {match.scoreA} — {match.scoreB}
                  </strong>
                  <span>{t('matches.teamB')}</span>
                </div>
              ) : null}

              <div className="match-foot">
                <div className="mini-bar">
                  <span style={{ width: `${Math.min((confirmed / match.maxPlayers) * 100, 100)}%` }} />
                </div>
                <small>
                  {confirmed}/{match.maxPlayers}
                </small>
              </div>
            </button>
          )
        })}
      </div>

      {list.length === 0 ? (
        <Empty title={tab === 'upcoming' ? t('matches.emptyUpcoming') : t('matches.emptyPast')} />
      ) : null}

      <AdSlot slot="matches" />
    </div>
  )
}
