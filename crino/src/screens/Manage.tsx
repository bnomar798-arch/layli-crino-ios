import { useState } from 'react'
import type { Bootstrap, Player, Subscription } from '../types'
import { dayMonthLabel, money, todayKey } from '../api'
import { Avatar, Button, Card, CopyChip, DayPicker, Empty, Field, Segmented, Sheet } from '../ui/kit'
import { AdSlot } from '../ui/AdSlot'
import { Icon } from '../ui/Icon'
import { CURRENCIES, isCurrency, useT, type Currency } from '../i18n'

type Tab = 'match' | 'team' | 'subs' | 'msg' | 'settings'

const REMIND_CHOICES = [1, 2, 3, 4, 6, 12, 24, 48]

function defaultMatchTime() {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  date.setHours(20, 0, 0, 0)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export default function Manage({
  data,
  onCreateMatch,
  onAddPlayer,
  onUpdatePlayer,
  onDeletePlayer,
  onAddSubscription,
  onUpdateSubscription,
  onArchiveSubscription,
  onNotify,
  onSaveReminders,
  onSaveCurrency,
  busy,
  tab,
  onTab,
}: {
  data: Bootstrap
  onCreateMatch: (body: {
    startsAt: string
    maxPlayers: number
    venue: string
    note: string
    price: number | null
  }) => Promise<void>
  onAddPlayer: (name: string, role: 'player' | 'manager') => Promise<{ name: string; code: string; password: string } | null>
  onUpdatePlayer: (id: string, body: Record<string, unknown>) => Promise<{ code?: string; password?: string }>
  onDeletePlayer: (id: string) => Promise<boolean>
  onAddSubscription: (body: {
    name: string
    amount: number
    period: 'monthly' | 'once'
    gate: boolean
    dueDay: number
  }) => Promise<void>
  onUpdateSubscription: (id: string, body: { amount: number; dueDay: number }) => Promise<boolean>
  onArchiveSubscription: (id: string) => Promise<boolean>
  onNotify: (userId: string, title: string, body: string) => Promise<void>
  onSaveReminders: (enabled: boolean, hours: number[]) => Promise<void>
  onSaveCurrency: (currency: Currency) => Promise<void>
  busy: string | null
  tab: Tab
  onTab: (tab: Tab) => void
}) {
  const t = useT()
  const owner = data.me.role === 'owner'
  const [startsAt, setStartsAt] = useState(defaultMatchTime())
  const [maxPlayers, setMaxPlayers] = useState('14')
  const [venue, setVenue] = useState('')
  const [note, setNote] = useState('')
  const [price, setPrice] = useState('')

  const [playerName, setPlayerName] = useState('')
  const [makeManager, setMakeManager] = useState(false)
  const [created, setCreated] = useState<{ name: string; code: string; password: string } | null>(null)
  const [resetFor, setResetFor] = useState<Player | null>(null)
  const [resetResult, setResetResult] = useState<{ code: string; password: string } | null>(null)
  const [deleteFor, setDeleteFor] = useState<Player | null>(null)

  const [subName, setSubName] = useState('')
  const [subAmount, setSubAmount] = useState('')
  const [subPeriod, setSubPeriod] = useState<'monthly' | 'once'>('monthly')
  const [subGate, setSubGate] = useState(true)
  const [subDueDay, setSubDueDay] = useState('5')
  const [editSub, setEditSub] = useState<Subscription | null>(null)
  const [editAmount, setEditAmount] = useState('')
  const [editDueDay, setEditDueDay] = useState('5')
  const [subDeleteFor, setSubDeleteFor] = useState<Subscription | null>(null)

  const [remindEnabled, setRemindEnabled] = useState(data.reminders.enabled)
  const [remindHours, setRemindHours] = useState<number[]>(data.reminders.hours)
  const [currency, setCurrency] = useState<Currency>(isCurrency(data.currency) ? data.currency : 'DZD')

  const [target, setTarget] = useState('all')
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')

  const managers = data.players.filter((player) => player.role !== 'player')

  const roleLabel = (role: Player['role']) =>
    role === 'owner' ? t('profile.role.owner') : role === 'manager' ? t('profile.role.manager') : t('profile.role.player')

  return (
    <div className="screen">
      <header className="page-head">
        <h1>{t('manage.title')}</h1>
        <p>{t('manage.subtitle', { managers: managers.length, players: data.players.length })}</p>
      </header>

      <AdSlot slot="manage" />

      <Segmented
        value={tab}
        onChange={onTab}
        options={[
          { value: 'match', label: t('manage.tab.match') },
          { value: 'team', label: t('manage.tab.team') },
          { value: 'subs', label: t('manage.tab.subs') },
          { value: 'msg', label: t('manage.tab.msg') },
          { value: 'settings', label: t('manage.tab.settings') },
        ]}
      />

      {tab === 'match' ? (
        <Card className="form">
          <h3>{t('manage.newMatch')}</h3>
          <Field label={t('manage.dateTime')}>
            <input type="datetime-local" value={startsAt} onChange={(event) => setStartsAt(event.target.value)} />
          </Field>
          <div className="form-grid">
            <Field label={t('manage.maxPlayers')}>
              <input
                type="number"
                value={maxPlayers}
                onChange={(event) => setMaxPlayers(event.target.value)}
                min={2}
                max={60}
                inputMode="numeric"
              />
            </Field>
            <Field label={t('manage.price')}>
              <input
                type="number"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                min={0}
                placeholder="500"
                inputMode="numeric"
              />
            </Field>
          </div>
          <Field label={t('manage.venue')}>
            <input
              value={venue}
              onChange={(event) => setVenue(event.target.value)}
              placeholder={t('manage.venuePlaceholder')}
            />
          </Field>
          <Field label={t('manage.note')}>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={3}
              placeholder={t('manage.notePlaceholder')}
            />
          </Field>
          <Button
            full
            size="lg"
            icon="ball"
            loading={busy === 'match'}
            onClick={async () => {
              await onCreateMatch({
                startsAt: new Date(startsAt).toISOString(),
                maxPlayers: Number(maxPlayers),
                venue,
                note,
                price: price === '' ? null : Number(price),
              })
              setNote('')
              setPrice('')
            }}
          >
            {t('manage.createMatch')}
          </Button>
          <p className="muted tiny">{t('manage.createMatchHint')}</p>
        </Card>
      ) : null}

      {tab === 'team' ? (
        <>
          <Card className="form">
            <h3>{t('manage.addPlayer')}</h3>
            <Field label={t('manage.playerName')}>
              <input
                value={playerName}
                onChange={(event) => setPlayerName(event.target.value)}
                placeholder={t('manage.playerNamePlaceholder')}
              />
            </Field>
            {owner ? (
              <label className="check-row">
                <input
                  type="checkbox"
                  checked={makeManager}
                  onChange={(event) => setMakeManager(event.target.checked)}
                />
                <span>{t('manage.makeManager')}</span>
              </label>
            ) : null}
            <Button
              full
              icon="plus"
              loading={busy === 'player'}
              onClick={async () => {
                const result = await onAddPlayer(playerName, makeManager ? 'manager' : 'player')
                if (result) {
                  setCreated(result)
                  setPlayerName('')
                  setMakeManager(false)
                }
              }}
            >
              {t('manage.createPlayer')}
            </Button>
          </Card>

          {created ? (
            <Card className="created-card">
              <span className="chip chip-ok">{t('manage.createdBadge', { name: created.name })}</span>
              <p className="muted small">{t('manage.createdHint')}</p>
              <div className="cred-row">
                <span>{t('manage.code')}</span>
                <CopyChip value={created.code} />
              </div>
              <div className="cred-row">
                <span>{t('manage.password')}</span>
                <CopyChip value={created.password} />
              </div>
              <Button variant="soft" size="sm" onClick={() => setCreated(null)}>
                {t('manage.okClose')}
              </Button>
            </Card>
          ) : null}

          <div className="list-head">
            <h3>{t('manage.playersList', { count: data.players.length })}</h3>
          </div>
          <div className="team-list">
            {data.players.map((player) => (
              <div className="team-row" key={player.id}>
                <Avatar name={player.name} size={40} />
                <div className="team-name">
                  <strong>{player.name}</strong>
                  <small>
                    <span className="mono">{player.code}</span> · {roleLabel(player.role)}
                  </small>
                </div>
                {player.role !== 'owner' ? (
                  <div className="team-actions">
                    {owner ? (
                      <button
                        className="mini-btn"
                        onClick={() => onUpdatePlayer(player.id, { role: player.role === 'manager' ? 'player' : 'manager' })}
                        title={player.role === 'manager' ? t('manage.demote') : t('manage.promote')}
                      >
                        <Icon name="shield" size={16} />
                      </button>
                    ) : null}
                    <button
                      className="mini-btn"
                      onClick={() => {
                        setResetFor(player)
                        setResetResult(null)
                      }}
                      title={t('manage.newPassword')}
                    >
                      <Icon name="copy" size={16} />
                    </button>
                    <button
                      className="mini-btn danger"
                      onClick={() => setDeleteFor(player)}
                      title={t('manage.deletePlayer')}
                    >
                      <Icon name="trash" size={16} />
                    </button>
                  </div>
                ) : (
                  <span className="chip chip-ok">{t('common.you')}</span>
                )}
              </div>
            ))}
          </div>
        </>
      ) : null}

      {tab === 'subs' ? (
        <>
          <Card className="form">
            <h3>{t('manage.newSub')}</h3>
            <Field label={t('manage.subName')}>
              <input
                value={subName}
                onChange={(event) => setSubName(event.target.value)}
                placeholder={t('manage.subNamePlaceholder')}
              />
            </Field>
            <div className="form-grid">
              <Field label={t('manage.amount')}>
                <input
                  type="number"
                  value={subAmount}
                  onChange={(event) => setSubAmount(event.target.value)}
                  min={0}
                  inputMode="numeric"
                />
              </Field>
              <Field label={t('manage.type')}>
                <select value={subPeriod} onChange={(event) => setSubPeriod(event.target.value as 'monthly' | 'once')}>
                  <option value="monthly">{t('manage.monthly')}</option>
                  <option value="once">{t('manage.once')}</option>
                </select>
              </Field>
            </div>
            {subPeriod === 'monthly' ? (
              <Field
                label={t('manage.dueDay')}
                hint={t('manage.dueDayHint', { date: dayMonthLabel(Number(subDueDay || 5), todayKey()) })}
              >
                <DayPicker value={Number(subDueDay || 5)} onChange={(day) => setSubDueDay(String(day))} />
              </Field>
            ) : null}
            <label className="check-row">
              <input type="checkbox" checked={subGate} onChange={(event) => setSubGate(event.target.checked)} />
              <span>{t('manage.gate')}</span>
            </label>
            <Button
              full
              loading={busy === 'sub'}
              onClick={async () => {
                await onAddSubscription({
                  name: subName,
                  amount: Number(subAmount || 0),
                  period: subPeriod,
                  gate: subGate,
                  dueDay: Number(subDueDay || 5),
                })
                setSubName('')
                setSubAmount('')
                setSubDueDay('5')
              }}
            >
              {t('manage.addSub')}
            </Button>
          </Card>

          <div className="list-head">
            <h3>{t('manage.currentSubs')}</h3>
          </div>
          <div className="sub-list">
            {data.subscriptions.map((subscription) => (
              <div className="sub-row" key={subscription.id}>
                <span className="row-icon gold">
                  <Icon name="wallet" size={18} />
                </span>
                <div>
                  <strong>{subscription.name}</strong>
                  <small>
                    {subscription.period === 'monthly'
                      ? t('manage.subMonthly', { date: dayMonthLabel(subscription.dueDay, todayKey()) })
                      : t('manage.once')}{' '}
                    · {subscription.gate ? t('manage.gateYes') : t('manage.gateNo')}
                  </small>
                </div>
                <span className="pay-amount">{money(subscription.amount)}</span>
                <button
                  className="mini-btn"
                  title={t('manage.editSub')}
                  onClick={() => {
                    setEditSub(subscription)
                    setEditAmount(String(subscription.amount))
                    setEditDueDay(String(subscription.dueDay))
                  }}
                >
                  <Icon name="edit" size={16} />
                </button>
                <button
                  className="mini-btn danger"
                  title={t('manage.deleteSub')}
                  onClick={() => setSubDeleteFor(subscription)}
                >
                  <Icon name="trash" size={16} />
                </button>
              </div>
            ))}
            {data.subscriptions.length === 0 ? <Empty title={t('manage.noSubs')} /> : null}
          </div>
        </>
      ) : null}

      {tab === 'msg' ? (
        <Card className="form">
          <h3>{t('manage.sendTitle')}</h3>
          <Field label={t('manage.to')}>
            <select value={target} onChange={(event) => setTarget(event.target.value)}>
              <option value="all">{t('manage.toAll')}</option>
              {data.players
                .filter((player) => player.id !== data.me.id)
                .map((player) => (
                  <option key={player.id} value={player.id}>
                    {player.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label={t('manage.msgTitle')}>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t('manage.msgTitlePlaceholder')}
            />
          </Field>
          <Field label={t('manage.message')}>
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              placeholder={t('manage.messagePlaceholder')}
            />
          </Field>
          <Button
            full
            icon="send"
            loading={busy === 'notify'}
            onClick={async () => {
              await onNotify(target, title, message)
              setTitle('')
              setMessage('')
            }}
          >
            {t('manage.send')}
          </Button>
        </Card>
      ) : null}

      {tab === 'settings' ? (
        <>
          <Card className="form">
            <h3>{t('manage.currency')}</h3>
            <p className="muted small">{t('manage.currencyHint')}</p>
            <div className="hour-chips">
              {CURRENCIES.map((code) => (
                <button
                  key={code}
                  type="button"
                  className={`hour-chip${currency === code ? ' active' : ''}`}
                  onClick={() => setCurrency(code)}
                >
                  {t(`currency.${code}`)}
                </button>
              ))}
            </div>
            <Button full loading={busy === 'currency'} onClick={() => onSaveCurrency(currency)}>
              {t('manage.saveCurrency')}
            </Button>
          </Card>
          <Card className="form">
            <h3>{t('manage.reminders')}</h3>
            <label className="check-row">
              <input
                type="checkbox"
                checked={remindEnabled}
                onChange={(event) => setRemindEnabled(event.target.checked)}
              />
              <span>{t('manage.remindToggle')}</span>
            </label>
            <Field label={t('manage.remindHours')} hint={t('manage.remindHoursHint')}>
              <div className="hour-chips">
                {REMIND_CHOICES.map((hours) => (
                  <button
                    key={hours}
                    type="button"
                    className={`hour-chip${remindHours.includes(hours) ? ' active' : ''}`}
                    onClick={() =>
                      setRemindHours((prev) =>
                        prev.includes(hours)
                          ? prev.filter((value) => value !== hours)
                          : [...prev, hours].sort((a, b) => b - a)
                      )
                    }
                  >
                    {hours === 1 ? t('manage.hourOne') : t('manage.hourN', { n: hours })}
                  </button>
                ))}
              </div>
            </Field>
            <Button full loading={busy === 'reminders'} onClick={() => onSaveReminders(remindEnabled, remindHours)}>
              {t('manage.saveReminders')}
            </Button>
          </Card>
          <Card>
            <h3>{t('manage.noteTitle')}</h3>
            <p className="muted small">{t('manage.noteBody')}</p>
          </Card>
        </>
      ) : null}

      <Sheet open={Boolean(resetFor)} title={t('manage.newPassword')} onClose={() => setResetFor(null)}>
        {resetFor ? (
          <div className="form">
            <p className="muted small">{t('manage.resetBody', { name: resetFor.name })}</p>
            <div className="cred-row">
              <span>{t('manage.code')}</span>
              <CopyChip value={resetFor.code} />
            </div>
            {resetResult ? (
              <div className="cred-row">
                <span>{t('manage.password')}</span>
                <CopyChip value={resetResult.password} />
              </div>
            ) : null}
            <Button
              full
              icon="spark"
              loading={busy === `reset:${resetFor.id}`}
              onClick={async () => {
                const result = await onUpdatePlayer(resetFor.id, { resetPassword: true })
                if (result.password) setResetResult({ code: resetFor.code, password: result.password })
              }}
            >
              {resetResult ? t('manage.resetNew') : t('manage.resetMake')}
            </Button>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={Boolean(deleteFor)} title={t('manage.deletePlayer')} onClose={() => setDeleteFor(null)}>
        {deleteFor ? (
          <div className="form">
            <p className="muted small">{t('manage.deleteBody', { name: deleteFor.name })}</p>
            <Button
              variant="danger"
              full
              icon="trash"
              loading={busy === `delete:${deleteFor.id}`}
              onClick={async () => {
                const ok = await onDeletePlayer(deleteFor.id)
                if (ok) setDeleteFor(null)
              }}
            >
              {t('common.delete')}
            </Button>
            <Button variant="soft" full onClick={() => setDeleteFor(null)}>
              {t('common.back')}
            </Button>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={Boolean(editSub)} title={t('manage.editSub')} onClose={() => setEditSub(null)}>
        {editSub ? (
          <div className="form">
            <p className="muted small">{editSub.name}</p>
            <Field label={t('manage.amount')}>
              <input
                type="number"
                value={editAmount}
                onChange={(event) => setEditAmount(event.target.value)}
                min={0}
                inputMode="numeric"
              />
            </Field>
            {editSub.period === 'monthly' ? (
              <Field
                label={t('manage.dueDay')}
                hint={t('manage.dueDayHint', { date: dayMonthLabel(Number(editDueDay || 5), todayKey()) })}
              >
                <DayPicker value={Number(editDueDay || 5)} onChange={(day) => setEditDueDay(String(day))} />
              </Field>
            ) : null}
            <Button
              full
              loading={busy === `sub:${editSub.id}`}
              onClick={async () => {
                const ok = await onUpdateSubscription(editSub.id, {
                  amount: Number(editAmount || 0),
                  dueDay: Number(editDueDay || 5),
                })
                if (ok) setEditSub(null)
              }}
            >
              {t('manage.saveEdit')}
            </Button>
          </div>
        ) : null}
      </Sheet>

      <Sheet open={Boolean(subDeleteFor)} title={t('manage.deleteSub')} onClose={() => setSubDeleteFor(null)}>
        {subDeleteFor ? (
          <div className="form">
            <p className="muted small">{t('manage.deleteSubBody', { name: subDeleteFor.name })}</p>
            <Button
              variant="danger"
              full
              icon="trash"
              loading={busy === `sub-del:${subDeleteFor.id}`}
              onClick={async () => {
                const ok = await onArchiveSubscription(subDeleteFor.id)
                if (ok) setSubDeleteFor(null)
              }}
            >
              {t('common.delete')}
            </Button>
            <Button variant="soft" full onClick={() => setSubDeleteFor(null)}>
              {t('common.back')}
            </Button>
          </div>
        ) : null}
      </Sheet>
    </div>
  )
}
