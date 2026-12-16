import { useState } from 'react'
import type { Bootstrap, Match, RsvpStatus } from '../types'
import { formatDate, formatTime, money } from '../api'
import { Avatar, Button, Card, Empty, Segmented, Sheet } from '../ui/kit'
import { AdSlot } from '../ui/AdSlot'
import { Icon } from '../ui/Icon'
import { useT } from '../i18n'

export default function MatchDetail({
  data,
  match,
  onBack,
  onBook,
  onCancel,
  onTeams,
  onUpdate,
  onRemovePlayer,
  onDeleteMatch,
  onRsvp,
  busy,
}: {
  data: Bootstrap
  match: Match
  onBack: () => void
  onBook: (id: string) => void
  onCancel: (id: string) => void
  onTeams: (id: string, assignments: { userId: string; team: 'A' | 'B' | null }[]) => Promise<void>
  onUpdate: (id: string, body: Record<string, unknown>) => Promise<void>
  onRemovePlayer: (id: string, userId: string) => Promise<void>
  onDeleteMatch: (id: string) => Promise<void>
  onRsvp: (id: string, status: RsvpStatus) => Promise<void>
  busy: string | null
}) {
  const t = useT()
  const manager = data.me.role !== 'player'
  const [side, setSide] = useState<'all' | 'A' | 'B'>('all')
  const [editingTeams, setEditingTeams] = useState(false)
  const [draft, setDraft] = useState<Record<string, 'A' | 'B' | null>>({})
  const [settings, setSettings] = useState(false)
  const [maxPlayers, setMaxPlayers] = useState(String(match.maxPlayers))
  const [venue, setVenue] = useState(match.venue)
  const [note, setNote] = useState(match.note)
  const [scoreA, setScoreA] = useState(match.scoreA === null ? '' : String(match.scoreA))
  const [scoreB, setScoreB] = useState(match.scoreB === null ? '' : String(match.scoreB))
  const [confirmDelete, setConfirmDelete] = useState(false)
  const hasScore = match.scoreA !== null && match.scoreB !== null

  const rsvpOf = (userId: string) => match.rsvps.find((entry) => entry.userId === userId)?.status || null
  const myRsvp = rsvpOf(data.me.id)
  const rsvpCount = (status: RsvpStatus) => match.rsvps.filter((entry) => entry.status === status).length
  const rsvpLabel: Record<RsvpStatus, string> = {
    yes: t('detail.rsvp.yes'),
    maybe: t('detail.rsvp.maybe'),
    no: t('detail.rsvp.no'),
  }

  const confirmed = match.bookings.filter((entry) => entry.state === 'confirmed')
  const waitlist = match.bookings.filter((entry) => entry.state === 'waitlist')
  const mine = match.bookings.find((entry) => entry.userId === data.me.id)
  const spots = Math.max(match.maxPlayers - confirmed.length, 0)
  const past = new Date(match.startsAt).getTime() < Date.now()

  const teamOf = (userId: string, current: 'A' | 'B' | null) =>
    editingTeams ? draft[userId] ?? current : current

  const list =
    side === 'all'
      ? confirmed
      : confirmed.filter((entry) => teamOf(entry.userId, entry.team) === side)

  const submitTeams = async () => {
    await onTeams(
      match.id,
      confirmed.map((entry) => ({ userId: entry.userId, team: draft[entry.userId] ?? entry.team }))
    )
    setEditingTeams(false)
    setDraft({})
  }

  return (
    <div className="screen detail">
      <header className="detail-head">
        <button className="icon-btn" onClick={onBack} aria-label={t('detail.back')}>
          <Icon name="back" />
        </button>
        <span className="eyebrow">{t('detail.eyebrow')}</span>
        {manager ? (
          <button className="icon-btn" onClick={() => setSettings(true)} aria-label={t('detail.settings')}>
            <Icon name="edit" />
          </button>
        ) : (
          <span style={{ width: 40 }} />
        )}
      </header>

      <article className="detail-hero">
        <div className="pitch" aria-hidden="true" />
        <span className={`chip ${match.status === 'open' ? 'chip-live' : 'chip-muted'}`}>
          {match.status === 'cancelled'
            ? t('home.status.cancelled')
            : match.status === 'closed'
              ? t('home.status.closed')
              : t('home.status.open')}
        </span>
        <h1>{formatDate(match.startsAt)}</h1>
        <div className="detail-meta">
          <span>
            <Icon name="clock" size={16} /> {formatTime(match.startsAt)}
          </span>
          {match.venue ? (
            <span>
              <Icon name="pin" size={16} /> {match.venue}
            </span>
          ) : null}
          {match.price ? (
            <span>
              <Icon name="wallet" size={16} /> {money(match.price)}
            </span>
          ) : null}
        </div>
        {match.note ? <p className="detail-note">{match.note}</p> : null}
        {hasScore ? (
          <div className="match-score">
            <span>{t('detail.teamA')}</span>
            <strong>
              {match.scoreA} — {match.scoreB}
            </strong>
            <span>{t('detail.teamB')}</span>
          </div>
        ) : null}
      </article>

      <Card className="capacity-card">
        <div className="capacity-row">
          <span>{t('detail.bookedCount', { c: confirmed.length, m: match.maxPlayers })}</span>
          <span className={spots === 0 ? 'text-danger' : 'text-lime'}>
            {spots === 0 ? t('home.full') : t('home.spotsLeft', { n: spots })}
          </span>
        </div>
        <div className="bar">
          <span style={{ width: `${Math.min((confirmed.length / match.maxPlayers) * 100, 100)}%` }} />
        </div>
        <div className="capacity-card-actions">
          {mine ? (
            <>
              <span className={`status-tag ${mine.state === 'confirmed' ? 'ok' : 'wait'}`}>
                {mine.state === 'confirmed'
                  ? t('detail.bookedYou')
                  : t('detail.waitlistPos', {
                      pos: waitlist.findIndex((entry) => entry.userId === data.me.id) + 1,
                    })}
              </span>
              <Button variant="danger" size="sm" onClick={() => onCancel(match.id)} loading={busy === match.id}>
                {t('detail.cancelBooking')}
              </Button>
            </>
          ) : (
            <Button
              full
              icon={spots === 0 ? 'users' : 'check'}
              onClick={() => onBook(match.id)}
              loading={busy === match.id}
              disabled={match.status !== 'open' || past}
            >
              {past
                ? t('detail.matchPassed')
                : spots === 0
                  ? t('home.joinWaitlist')
                  : t('home.book')}
            </Button>
          )}
        </div>
      </Card>

      {match.status !== 'cancelled' ? (
        <Card className="rsvp-card">
          <h3>{t('detail.rsvpTitle')}</h3>
          <div className="rsvp-actions">
            {(['yes', 'maybe', 'no'] as RsvpStatus[]).map((status) => (
              <button
                key={status}
                className={`rsvp-btn ${status}${myRsvp === status ? ' active' : ''}`}
                disabled={busy === `rsvp:${match.id}`}
                onClick={() => onRsvp(match.id, status)}
              >
                {rsvpLabel[status]}
              </button>
            ))}
          </div>
          <p className="muted small">
            {t('detail.rsvpSummary', {
              yes: rsvpCount('yes'),
              maybe: rsvpCount('maybe'),
              no: rsvpCount('no'),
            })}
          </p>
        </Card>
      ) : null}

      <div className="teams-head">
        <h2>{t('detail.players')}</h2>
        {manager ? (
          editingTeams ? (
            <div className="team-edit-actions">
              <button
                className="link"
                onClick={() => {
                  setEditingTeams(false)
                  setDraft({})
                }}
              >
                {t('common.cancel')}
              </button>
              <Button size="sm" onClick={submitTeams}>
                {t('detail.saveTeams')}
              </Button>
            </div>
          ) : (
            <button className="link" onClick={() => setEditingTeams(true)}>
              <Icon name="edit" size={14} /> {t('detail.assignTeams')}
            </button>
          )
        ) : null}
      </div>

      <Segmented
        value={side}
        onChange={setSide}
        options={[
          { value: 'all', label: t('common.all') },
          { value: 'A', label: t('detail.teamA') },
          { value: 'B', label: t('detail.teamB') },
        ]}
      />

      <div className="squad">
        {list.map((entry, index) => (
          <div className="squad-row" key={entry.userId}>
            <span className="squad-index">{index + 1}</span>
            <Avatar name={entry.name} size={38} />
            <div className="squad-name">
              <strong>{entry.name}</strong>
              {entry.team ? (
                <small>{t('detail.teamOf', { team: entry.team })}</small>
              ) : (
                <small className="muted">{t('detail.noTeam')}</small>
              )}
            </div>
            {rsvpOf(entry.userId) ? (
              <span className={`rsvp-tag ${rsvpOf(entry.userId)}`}>
                {rsvpLabel[rsvpOf(entry.userId) as RsvpStatus]}
              </span>
            ) : null}
            {entry.userId === data.me.id ? <span className="chip chip-ok">{t('common.you')}</span> : null}
            {manager && !editingTeams ? (
              <button
                className="squad-remove"
                onClick={() => onRemovePlayer(match.id, entry.userId)}
                aria-label={t('detail.removeAria', { name: entry.name })}
                title={t('detail.removeTitle')}
              >
                ✕
              </button>
            ) : null}
            {editingTeams ? (
              <div className="team-toggle">
                {(['A', 'B', null] as const).map((team) => (
                  <button
                    key={String(team)}
                    className={(draft[entry.userId] ?? entry.team) === team ? 'active' : ''}
                    onClick={() => setDraft((prev) => ({ ...prev, [entry.userId]: team }))}
                  >
                    {team ?? '—'}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ))}
        {list.length === 0 ? <Empty title={t('detail.emptySide')} /> : null}
      </div>

      {waitlist.length > 0 ? (
        <>
          <div className="teams-head">
            <h2>{t('detail.waitlistTitle')}</h2>
            <span className="muted small">{t('detail.waitlistCount', { count: waitlist.length })}</span>
          </div>
          <div className="squad">
            {waitlist.map((entry, index) => (
              <div className="squad-row wait" key={entry.userId}>
                <span className="squad-index">#{index + 1}</span>
                <Avatar name={entry.name} size={34} />
                <div className="squad-name">
                  <strong>{entry.name}</strong>
                  <small>{t('detail.waitlistNote')}</small>
                </div>
              </div>
            ))}
          </div>
        </>
      ) : null}

      <AdSlot slot="match" />

      {manager ? (
        <Card className="manager-box">
          <h3>{t('detail.manage')}</h3>
          <div className="score-form">
            <label className="field">
              <span className="field-label">{t('detail.scoreA')}</span>
              <input
                type="number"
                min={0}
                max={99}
                value={scoreA}
                onChange={(event) => setScoreA(event.target.value)}
                placeholder="0"
              />
            </label>
            <label className="field">
              <span className="field-label">{t('detail.scoreB')}</span>
              <input
                type="number"
                min={0}
                max={99}
                value={scoreB}
                onChange={(event) => setScoreB(event.target.value)}
                placeholder="0"
              />
            </label>
          </div>
          <div className="manager-actions">
            <Button
              size="sm"
              loading={busy === 'match-update'}
              onClick={() =>
                onUpdate(match.id, {
                  scoreA: scoreA === '' ? null : Number(scoreA),
                  scoreB: scoreB === '' ? null : Number(scoreB),
                })
              }
            >
              {t('detail.saveScore')}
            </Button>
            {hasScore ? (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setScoreA('')
                  setScoreB('')
                  onUpdate(match.id, { scoreA: null, scoreB: null })
                }}
              >
                {t('detail.removeScore')}
              </Button>
            ) : null}
          </div>
          <div className="manager-actions">
            <Button
              variant="soft"
              size="sm"
              onClick={() => onUpdate(match.id, { status: match.status === 'open' ? 'closed' : 'open' })}
            >
              {match.status === 'open' ? t('detail.closeSignup') : t('detail.openSignup')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onUpdate(match.id, { status: 'cancelled' })}>
              {t('detail.cancelMatch')}
            </Button>
            <Button variant="danger" size="sm" onClick={() => setConfirmDelete(true)}>
              {t('detail.deleteMatch')}
            </Button>
          </div>
        </Card>
      ) : null}

      <Sheet open={confirmDelete} title={t('detail.deleteMatch')} onClose={() => setConfirmDelete(false)}>
        <p className="muted">{t('detail.deleteBody')}</p>
        <div className="form">
          <Button
            variant="danger"
            full
            icon="trash"
            loading={busy === `delete-match:${match.id}`}
            onClick={() => onDeleteMatch(match.id)}
          >
            {t('common.delete')}
          </Button>
          <Button variant="soft" full onClick={() => setConfirmDelete(false)}>
            {t('common.back')}
          </Button>
        </div>
      </Sheet>

      <Sheet open={settings} title={t('detail.editMatch')} onClose={() => setSettings(false)}>
        <div className="form">
          <label className="field">
            <span className="field-label">{t('detail.maxPlayers')}</span>
            <input
              type="number"
              value={maxPlayers}
              onChange={(event) => setMaxPlayers(event.target.value)}
              min={2}
              max={60}
            />
          </label>
          <label className="field">
            <span className="field-label">{t('detail.venue')}</span>
            <input
              value={venue}
              onChange={(event) => setVenue(event.target.value)}
              placeholder={t('detail.venuePlaceholder')}
            />
          </label>
          <label className="field">
            <span className="field-label">{t('detail.note')}</span>
            <textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} />
          </label>
          <Button
            full
            onClick={async () => {
              await onUpdate(match.id, { maxPlayers: Number(maxPlayers), venue, note })
              setSettings(false)
            }}
          >
            {t('detail.saveChanges')}
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
