import { useEffect, useState } from 'react'
import type { Bootstrap } from '../types'
import {
  dayCount,
  dayMonthLabel,
  formatDateTime,
  money,
  monthLabel,
  monthName,
  shiftMonth,
  todayDay,
  todayKey,
} from '../api'
import { Avatar, Button, Card, DayPicker, Empty, Field, Sheet } from '../ui/kit'
import { Icon } from '../ui/Icon'
import { AdSlot } from '../ui/AdSlot'
import { useT } from '../i18n'

export default function Money({
  data,
  month,
  onMonth,
  onToggle,
  onMarkAllPaid,
  onAddSubscription,
  busy,
}: {
  data: Bootstrap
  month: string
  onMonth: (month: string) => void
  onToggle: (subscriptionId: string, userId: string, paid: boolean) => Promise<void>
  onMarkAllPaid: (subscriptionId: string, month: string) => Promise<void>
  onAddSubscription: (body: {
    name: string
    amount: number
    period: 'monthly' | 'once'
    gate: boolean
    dueDay: number
  }) => Promise<void>
  busy: string | null
}) {
  const t = useT()
  const manager = data.me.role !== 'player'
  const [selected, setSelected] = useState(data.subscriptions[0]?.id || '')
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [period, setPeriod] = useState<'monthly' | 'once'>('monthly')
  const [gate, setGate] = useState(true)
  const [dueDay, setDueDay] = useState('5')
  const [onlyUnpaid, setOnlyUnpaid] = useState(false)

  useEffect(() => {
    if (!data.subscriptions.some((subscription) => subscription.id === selected)) {
      setSelected(data.subscriptions[0]?.id || '')
    }
  }, [data.subscriptions, selected])

  const subscription = data.subscriptions.find((entry) => entry.id === selected)
  const periodKey = subscription?.period === 'once' ? 'once' : month
  const players = manager ? data.players : data.players.filter((player) => player.id === data.me.id)

  const rows = players.map((player) => {
    const payment = data.payments.find(
      (entry) =>
        entry.subscriptionId === selected && entry.userId === player.id && entry.periodKey === periodKey
    )
    return { player, paid: payment?.paid ?? false }
  })

  const paidCount = rows.filter((row) => row.paid).length
  const unpaidCount = rows.length - paidCount
  const price = subscription?.amount ?? 0
  const paidTotal = paidCount * price
  const unpaidTotal = unpaidCount * price
  const total = rows.length * price
  const visibleRows = onlyUnpaid ? rows.filter((row) => !row.paid) : rows

  const currentMonth = todayKey()
  const nowDay = todayDay()
  const deadline = subscription?.dueDay ?? 5
  const monthly = subscription?.period !== 'once'
  const pastDue = monthly && nowDay > deadline
  // العداد كيتحسب على الشهر الحالي (الشهر اللي كيتخلص فيه)
  const currentMonthName = monthName(currentMonth)
  const daysLeft = deadline - nowDay

  return (
    <div className="screen">
      <header className="page-head">
        <h1>{t('money.title')}</h1>
        <p>{manager ? t('money.subtitleManager') : t('money.subtitlePlayer')}</p>
      </header>

      <AdSlot slot="money" />

      <div className="month-nav">
        <button
          className="icon-btn"
          onClick={() => onMonth(shiftMonth(month, -1))}
          aria-label={t('money.prevMonth')}
        >
          <Icon name="chevron" />
        </button>
        <strong>{subscription && monthly ? dayMonthLabel(deadline, month) : monthLabel(month)}</strong>
        <button
          className="icon-btn"
          onClick={() => onMonth(shiftMonth(month, 1))}
          disabled={month >= currentMonth}
          aria-label={t('money.nextMonth')}
        >
          <Icon name="back" />
        </button>
      </div>

      {data.subscriptions.length > 0 ? (
        <div className="sub-chips">
          {data.subscriptions.map((entry) => (
            <button
              key={entry.id}
              className={`sub-chip${entry.id === selected ? ' active' : ''}`}
              onClick={() => setSelected(entry.id)}
            >
              {entry.name}
              {entry.amount > 0 ? <small>{money(entry.amount)}</small> : null}
            </button>
          ))}
          {manager ? (
            <button className="sub-chip add" onClick={() => setAdding(true)}>
              <Icon name="plus" size={15} /> {t('money.add')}
            </button>
          ) : null}
        </div>
      ) : null}

      {subscription ? (
        <>
          <div className="money-stats">
            <div className="stat">
              <small>{t('money.paid')}</small>
              <strong className="text-lime">{paidCount}</strong>
            </div>
            <div className="stat">
              <small>{t('money.paidThisMonth')}</small>
              <strong>{money(paidTotal)}</strong>
            </div>
            <div className="stat">
              <small>{t('money.remaining')}</small>
              <strong className="text-danger">{money(unpaidTotal)}</strong>
            </div>
          </div>
          <p className="money-total muted tiny">
            {t('money.expected', { total: money(total), count: unpaidCount })}
          </p>

          <p className={`deadline-note${pastDue && unpaidCount > 0 ? ' late' : ''}`}>
            <Icon name="calendar" size={14} />
            {monthly ? (
              <>
                <b>{t('money.deadlineLabel')}</b>{' '}
                {daysLeft > 0
                  ? t('money.daysLeft', {
                      days: dayCount(daysLeft),
                      day: deadline,
                      month: currentMonthName,
                    })
                  : daysLeft === 0
                    ? t('money.todayLast', { day: deadline, month: currentMonthName })
                    : t('money.daysPast', {
                        days: dayCount(Math.abs(daysLeft)),
                        day: deadline,
                        month: currentMonthName,
                      })}
                {pastDue && unpaidCount > 0 ? t('money.noPlaySuffix') : ''}
              </>
            ) : (
              t('money.onceDeadline')
            )}
          </p>

          {!manager ? (
            <Card className={rows[0]?.paid ? 'paid-card' : 'unpaid-card'}>
              <div className="pay-state">
                <span className={`pay-icon ${rows[0]?.paid ? 'ok' : 'bad'}`}>
                  <Icon name={rows[0]?.paid ? 'check' : 'x'} size={22} />
                </span>
                <div>
                  <strong>{rows[0]?.paid ? t('money.paidCard') : t('money.unpaidCard')}</strong>
                  <small>
                    {subscription.name} · {subscription.period === 'once' ? t('money.once') : monthLabel(month)}
                    {subscription.amount > 0 ? ` · ${money(subscription.amount)}` : ''}
                  </small>
                </div>
              </div>
              {!rows[0]?.paid && subscription.gate ? (
                <p className="muted small">
                  {monthly && !pastDue
                    ? t('money.deadlineInfo', {
                        day: deadline,
                        month: currentMonthName,
                        days: dayCount(Math.max(daysLeft, 0)),
                      })
                    : t('money.gateInfo')}
                </p>
              ) : null}
            </Card>
          ) : (
            <>
              {rows.length > 1 ? (
                <div className="filter-row">
                  <button className={onlyUnpaid ? '' : 'active'} onClick={() => setOnlyUnpaid(false)}>
                    {t('money.filterAll', { count: rows.length })}
                  </button>
                  <button className={onlyUnpaid ? 'active' : ''} onClick={() => setOnlyUnpaid(true)}>
                    {t('money.filterUnpaid', { count: unpaidCount })}
                  </button>
                </div>
              ) : null}
              <div className="pay-list">
                {visibleRows.map(({ player, paid }) => (
                  <div key={player.id} className={`pay-row${paid ? '' : ' is-unpaid'}`}>
                    <Avatar name={player.name} size={38} />
                    <div className="pay-name">
                      <strong>{player.name}</strong>
                      <small className={paid ? 'text-muted' : 'text-danger'}>
                        {paid
                          ? t('money.paidTag')
                          : pastDue || !monthly
                            ? t('money.unpaidPast')
                            : t('money.unpaidUntil', {
                                days: dayCount(daysLeft),
                                day: deadline,
                                month: currentMonthName,
                              })}
                      </small>
                    </div>
                    {subscription.amount > 0 ? <span className="pay-amount">{money(subscription.amount)}</span> : null}
                    <button
                      className={`switch${paid ? ' on' : ''}`}
                      role="switch"
                      aria-checked={paid}
                      aria-label={t('money.toggleAria', { name: player.name })}
                      disabled={busy === `${selected}:${player.id}`}
                      onClick={() => onToggle(selected, player.id, !paid)}
                    >
                      <span />
                    </button>
                  </div>
                ))}
                {visibleRows.length === 0 ? (
                  <Empty title={onlyUnpaid ? t('money.allPaid') : t('money.noPlayers')} />
                ) : null}
              </div>
              {unpaidCount > 0 ? (
                <Button
                  variant="soft"
                  full
                  loading={busy === 'bulk'}
                  onClick={() => onMarkAllPaid(selected, month)}
                >
                  {t('money.markAll')}
                </Button>
              ) : null}
            </>
          )}
        </>
      ) : (
        <Card>
          <Empty title={t('money.emptyTitle')} body={manager ? t('money.emptyManager') : ''} />
          {manager ? (
            <Button icon="plus" full onClick={() => setAdding(true)}>
              {t('money.addSub')}
            </Button>
          ) : null}
        </Card>
      )}

      {manager && data.paymentLog.length > 0 ? (
        <Card className="log-card">
          <h3>{t('money.log')}</h3>
          <div className="log-list">
            {data.paymentLog.slice(0, 12).map((entry) => (
              <div className="log-row" key={entry.id}>
                <span className={`log-dot ${entry.action}`} />
                <div className="log-main">
                  <strong>{entry.userName}</strong>
                  <small className="muted">
                    {entry.subscriptionName} · {formatDateTime(entry.createdAt)}
                    {entry.actorName ? t('money.logBy', { name: entry.actorName }) : ''}
                  </small>
                </div>
                <span className={entry.action === 'paid' ? 'text-lime' : 'text-danger'}>
                  {entry.action === 'paid' ? money(entry.amount) : t('money.logRemoved')}
                </span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}

      <Sheet open={adding} title={t('money.newSub')} onClose={() => setAdding(false)}>
        <div className="form">
          <Field label={t('money.subName')}>
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={t('money.subNamePlaceholder')}
            />
          </Field>
          <Field label={t('money.amount')}>
            <input
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
              placeholder="1000"
              min={0}
            />
          </Field>
          <Field label={t('money.type')}>
            <div className="segmented">
              <button className={period === 'monthly' ? 'active' : ''} onClick={() => setPeriod('monthly')}>
                {t('money.monthly')}
              </button>
              <button className={period === 'once' ? 'active' : ''} onClick={() => setPeriod('once')}>
                {t('money.onceLabel')}
              </button>
            </div>
          </Field>
          {period === 'monthly' ? (
            <Field
              label={t('money.dueDay')}
              hint={t('money.dueDayHint', { date: dayMonthLabel(Number(dueDay || 5), currentMonth) })}
            >
              <DayPicker value={Number(dueDay || 5)} onChange={(day) => setDueDay(String(day))} />
            </Field>
          ) : null}
          <label className="check-row">
            <input type="checkbox" checked={gate} onChange={(event) => setGate(event.target.checked)} />
            <span>{t('money.gate')}</span>
          </label>
          <Button
            full
            loading={busy === 'new-sub'}
            onClick={async () => {
              await onAddSubscription({
                name,
                amount: Number(amount || 0),
                period,
                gate,
                dueDay: Number(dueDay || 5),
              })
              setName('')
              setAmount('')
              setDueDay('5')
              setAdding(false)
            }}
          >
            {t('money.saveSub')}
          </Button>
        </div>
      </Sheet>
    </div>
  )
}
