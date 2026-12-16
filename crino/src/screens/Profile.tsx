import { useEffect, useState } from 'react'
import type { Bootstrap, SupportPayload } from '../types'
import { api, relativeTime } from '../api'
import { pushStatus, type PushStatus } from '../push'
import { Avatar, Button, Card, CopyChip, Empty, Field, Segmented, Sheet } from '../ui/kit'
import { AdSlot } from '../ui/AdSlot'
import { Icon } from '../ui/Icon'
import { InstallHelp } from '../ui/InstallHelp'
import { useI18n, type Locale } from '../i18n'
import '../support.css'

export default function Profile({
  data,
  onChangePassword,
  onLogout,
  onManage,
  onAdmin,
  onEnablePush,
  onDeleteAccount,
  busy,
}: {
  data: Bootstrap
  onChangePassword: (current: string, next: string) => Promise<void>
  onDeleteAccount: (password: string) => Promise<void>
  onLogout: () => void
  onManage: () => void
  onAdmin: () => void
  onEnablePush: () => Promise<PushStatus | null>
  busy: string | null
}) {
  const { t, locale, setLocale } = useI18n()
  const { me } = data
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [open, setOpen] = useState(false)
  const [dangerOpen, setDangerOpen] = useState(false)
  const [dangerPass, setDangerPass] = useState('')
  const [push, setPush] = useState<PushStatus | null>(null)
  const [theme, setTheme] = useState<'dark' | 'light'>(() =>
    localStorage.getItem('crino-theme') === 'light' ? 'light' : 'dark'
  )

  const applyTheme = (next: 'dark' | 'light') => {
    setTheme(next)
    try {
      localStorage.setItem('crino-theme', next)
    } catch {
      // المتصفح كيمنع التخزين
    }
    document.documentElement.dataset.theme = next
  }

  useEffect(() => {
    pushStatus()
      .then(setPush)
      .catch(() => setPush('unsupported'))
  }, [])

  const roleLabel: Record<string, string> = {
    owner: t('profile.role.owner'),
    manager: t('profile.role.manager'),
    player: t('profile.role.player'),
  }

  const pushText: Record<PushStatus, string> = {
    granted: t('profile.push.granted'),
    prompt: t('profile.push.prompt'),
    denied: t('profile.push.denied'),
    'needs-install': t('profile.push.needsInstall'),
    unsupported: t('profile.push.unsupported'),
  }

  const localeOptions: { value: Locale; label: string }[] = [
    { value: 'ar', label: t('profile.language.ar') },
    { value: 'fr', label: t('profile.language.fr') },
    { value: 'en', label: t('profile.language.en') },
    { value: 'de', label: t('profile.language.de') },
    { value: 'es', label: t('profile.language.es') },
  ]

  return (
    <div className="screen">
      <header className="profile-head">
        <Avatar name={me.name} size={76} ring />
        <h1>{me.name}</h1>
        <span className="role-pill">
          <Icon name="shield" size={14} /> {roleLabel[me.role]}
        </span>
        <div className="code-line">
          <span>{t('profile.yourCode')}</span>
          <CopyChip value={me.code} />
        </div>
      </header>

      <AdSlot slot="profile" />

      {me.role !== 'player' ? (
        <button className="row-btn" onClick={onManage}>
          <span className="row-icon lime">
            <Icon name="edit" size={18} />
          </span>
          <span>
            <strong>{t('profile.admin')}</strong>
            <small>{t('profile.adminSub')}</small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      ) : null}

      {me.isAdmin ? (
        <button className="row-btn" onClick={onAdmin}>
          <span className="row-icon lime">
            <Icon name="spark" size={18} />
          </span>
          <span>
            <strong>{t('ad.console')}</strong>
            <small>{t('ad.sub.overview')}</small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      ) : null}

      <SupportCard />

      <Card>
        <button className="collapse-head" onClick={() => setOpen((value) => !value)}>
          <span className="row-icon blue">
            <Icon name="shield" size={18} />
          </span>
          <span>
            <strong>{t('profile.changePassword')}</strong>
            <small>{t('profile.changePasswordSub')}</small>
          </span>
          <Icon name={open ? 'chevron' : 'back'} size={16} />
        </button>
        {open ? (
          <div className="form" style={{ marginTop: 14 }}>
            <Field label={t('profile.currentPassword')}>
              <input type="password" value={current} onChange={(event) => setCurrent(event.target.value)} />
            </Field>
            <Field label={t('profile.newPassword')}>
              <input type="password" value={next} onChange={(event) => setNext(event.target.value)} />
            </Field>
            <Button
              full
              loading={busy === 'password'}
              onClick={async () => {
                await onChangePassword(current, next)
                setCurrent('')
                setNext('')
                setOpen(false)
              }}
            >
              {t('common.save')}
            </Button>
          </div>
        ) : null}
      </Card>

      <Card>
        <h3>
          <Icon name="spark" size={17} /> {t('profile.appearance')}
        </h3>
        <Segmented
          value={theme}
          onChange={applyTheme}
          options={[
            { value: 'dark', label: t('profile.theme.dark') },
            { value: 'light', label: t('profile.theme.light') },
          ]}
        />
      </Card>

      <Card>
        <h3>
          <Icon name="ball" size={17} /> {t('profile.language')}
        </h3>
        <p className="muted small">{t('profile.languageSub')}</p>
        <Segmented
          value={locale}
          onChange={(next) => {
            setLocale(next)
            // باش الإشعارات الجاية تجي بنفس اللغة
            api.setLocale(next).catch(() => {})
          }}
          options={localeOptions}
        />
      </Card>

      <BillingCard />

      <Card className="install-card">
        <h3>
          <Icon name="spark" size={17} /> {t('profile.installTitle')}
        </h3>
        <InstallHelp variant="inline" />
        <div className="install-step">
          <span className="os">iPhone</span>
          <p>{t('profile.installIphone')}</p>
        </div>
        <div className="install-step">
          <span className="os">Android</span>
          <p>{t('profile.installAndroid')}</p>
        </div>
        <p className="muted small">{t('profile.installNote')}</p>
      </Card>

      <Card className="install-card">
        <h3>
          <Icon name="bell" size={17} /> {t('profile.pushTitle')}
        </h3>
        <p className="muted small">{push ? pushText[push] : t('profile.pushChecking')}</p>
        {push && push !== 'granted' ? (
          <Button
            full
            loading={busy === 'push'}
            disabled={push === 'unsupported' || push === 'needs-install'}
            onClick={async () => {
              const state = await onEnablePush()
              if (state) setPush(state)
            }}
          >
            {t('profile.enablePush')}
          </Button>
        ) : null}
      </Card>

      <Card>
        <button className="collapse-head" onClick={() => setDangerOpen((value) => !value)}>
          <span className="row-icon danger">
            <Icon name="trash" size={18} />
          </span>
          <span>
            <strong>{t('profile.dangerTitle')}</strong>
            <small>{t('profile.dangerSub')}</small>
          </span>
          <Icon name={dangerOpen ? 'chevron' : 'back'} size={16} />
        </button>
        {dangerOpen ? (
          <div className="form" style={{ marginTop: 14 }}>
            <p className="muted small">{t('profile.deleteAccountHint')}</p>
            <Field label={t('profile.currentPassword')}>
              <input
                type="password"
                value={dangerPass}
                onChange={(event) => setDangerPass(event.target.value)}
              />
            </Field>
            <Button
              variant="danger"
              full
              icon="trash"
              loading={busy === 'delete-account'}
              disabled={!dangerPass}
              onClick={async () => {
                await onDeleteAccount(dangerPass)
                setDangerPass('')
                setDangerOpen(false)
              }}
            >
              {t('common.delete')}
            </Button>
          </div>
        ) : null}
      </Card>

      <Button variant="ghost" full icon="logout" onClick={onLogout}>
        {t('profile.logout')}
      </Button>
      <p className="muted tiny center">{t('profile.version')}</p>
    </div>
  )
}

// الدعم: المستخدم كيكتب مشكل، والمسير الأول كيرد عليه من لوحة التحكم
function SupportCard() {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(false)
  const [payload, setPayload] = useState<SupportPayload | null>(null)
  const [subject, setSubject] = useState('')
  const [body, setBody] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  const load = async () => {
    try {
      setPayload(await api.supportList())
    } catch {
      setPayload(null)
    }
  }

  useEffect(() => {
    if (open) load()
  }, [open])

  const submit = async () => {
    setBusy(true)
    setNote('')
    try {
      await api.supportCreate({ subject, body })
      setSubject('')
      setBody('')
      setForm(false)
      setNote(t('support.sent'))
      await load()
    } catch (error) {
      setNote(error instanceof Error ? error.message : t('app.error.generic'))
    } finally {
      setBusy(false)
    }
  }

  const tickets = payload?.tickets || []
  const messages = payload?.messages || []

  return (
    <>
      <Card>
        <button className="collapse-head" onClick={() => setOpen(true)}>
          <span className="row-icon lime">
            <Icon name="bell" size={18} />
          </span>
          <span>
            <strong>{t('support.title')}</strong>
            <small>{t('support.sub')}</small>
          </span>
          <Icon name="chevron" size={16} />
        </button>
      </Card>

      <Sheet open={open} title={t('support.title')} onClose={() => setOpen(false)}>
        <div className="form">
          {form ? (
            <>
              <Field label={t('support.subject')}>
                <input value={subject} onChange={(event) => setSubject(event.target.value)} />
              </Field>
              <Field label={t('support.message')}>
                <textarea rows={4} value={body} onChange={(event) => setBody(event.target.value)} />
              </Field>
              <Button full loading={busy} disabled={body.trim().length < 5} onClick={submit}>
                {t('support.send')}
              </Button>
            </>
          ) : (
            <Button variant="soft" full icon="plus" onClick={() => setForm(true)}>
              {t('support.new')}
            </Button>
          )}
          {note ? <p className="muted small">{note}</p> : null}
        </div>

        <div className="support-list">
          {tickets.length === 0 ? <Empty icon="bell" title={t('support.empty')} /> : null}
          {tickets.map((ticket) => (
            <div className="support-ticket" key={ticket.id}>
              <div className="support-ticket-head">
                <strong>{ticket.subject}</strong>
                <span className={`chip ${ticket.status === 'open' ? 'chip-live' : 'chip-muted'}`}>
                  {ticket.status === 'open' ? t('ad.support.open') : t('ad.support.closed')}
                </span>
              </div>
              <small className="muted">{relativeTime(ticket.updatedAt)}</small>
              {messages
                .filter((message) => message.ticketId === ticket.id)
                .map((message) => (
                  <p className={`support-msg${message.fromAdmin ? ' admin' : ''}`} key={message.id}>
                    <span>
                      {message.fromAdmin ? t('support.team') : t('support.you')} · {relativeTime(message.createdAt)}
                    </span>
                    {message.body}
                  </p>
                ))}
            </div>
          ))}
        </div>
      </Sheet>
    </>
  )
}

// كارت الاشتراك فالتطبيق: دابا غير scaffold، الخلاص مطفي (PayPal sandbox)
function BillingCard() {
  const { t } = useI18n()
  const [status, setStatus] = useState<Awaited<ReturnType<typeof api.billingStatus>> | null>(null)

  useEffect(() => {
    api
      .billingStatus()
      .then(setStatus)
      .catch(() => setStatus(null))
  }, [])

  if (!status) return null

  return (
    <Card className="billing-card">
      <h3>
        <Icon name="wallet" size={17} /> {t('billing.title')}
      </h3>
      <p className="muted small">{t('billing.subtitle')}</p>
      {status.plans.map((plan) => (
        <div className="billing-plan" key={plan.id}>
          <span>
            <strong>{plan.name}</strong>
            <small className="muted">
              {t('billing.plan', {
                name: plan.interval === 'month' ? t('money.monthly') : t('billing.sandbox'),
                price: `${plan.amount} ${plan.currency}`,
              })}
            </small>
          </span>
          <span className={`chip ${status.enabled ? 'chip-live' : 'chip-muted'}`}>
            {status.enabled ? status.environment : t('billing.off')}
          </span>
        </div>
      ))}
      <Button variant="soft" full disabled>
        {t('billing.button')}
      </Button>
      <p className="muted tiny">{status.enabled ? t('billing.soon') : t('billing.off')}</p>
    </Card>
  )
}
