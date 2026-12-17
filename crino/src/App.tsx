import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { Bootstrap } from './types'
import { api, ApiError, todayKey } from './api'
import { enablePush } from './push'
import Auth from './screens/Auth'
import Landing from './screens/Landing'
import Home from './screens/Home'
import { Icon } from './ui/Icon'
import { isCurrency, useI18n } from './i18n'

// الشاشات الثقيلة كتتحمل غير منين كيتسحقو، باش التطبيق يتفتح أسرع
const Matches = lazy(() => import('./screens/Matches'))
const MatchDetail = lazy(() => import('./screens/MatchDetail'))
const Money = lazy(() => import('./screens/Money'))
const Manage = lazy(() => import('./screens/Manage'))
const Notifications = lazy(() => import('./screens/Notifications'))
const Profile = lazy(() => import('./screens/Profile'))
const Admin = lazy(() => import('./screens/Admin'))

const screenFallback = (
  <div className="screen-loading">
    <span className="spinner" />
  </div>
)

type View = 'home' | 'matches' | 'money' | 'manage' | 'profile' | 'notifications' | 'detail'
type ManageTab = 'match' | 'team' | 'subs' | 'msg' | 'settings'
type Toast = { text: string; tone: 'ok' | 'bad' }

export default function App() {
  const [booting, setBooting] = useState(true)
  const [needsSetup, setNeedsSetup] = useState(false)
  const [data, setData] = useState<Bootstrap | null>(null)
  // الصفحة العامة كتبان للزائر، و«دخول» كتحوّلو لشاشة الكود + كلمة السر
  const [showAuth, setShowAuth] = useState(false)
  // من شاشة الدخول: كنفتحو إما «دخول» وإما «إنشاء فريق»
  const [authMode, setAuthMode] = useState<'login' | 'setup'>('login')
  const [month, setMonth] = useState(todayKey())
  const [view, setView] = useState<View>('home')
  const [matchId, setMatchId] = useState<string | null>(null)
  const [manageTab, setManageTab] = useState<ManageTab>('match')
  const [busy, setBusy] = useState<string | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const toastTimer = useRef<number | undefined>(undefined)
  const { t, locale, setCurrency } = useI18n()
  const localeSynced = useRef(false)

  const notify = useCallback((text: string, tone: 'ok' | 'bad' = 'ok') => {
    setToast({ text, tone })
    window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 2800)
  }, [])

  const refresh = useCallback(
    async (nextMonth?: string) => {
      const payload = await api.bootstrap(nextMonth ?? month)
      setData(payload)
      return payload
    },
    [month]
  )

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const auth = await api.auth()
        if (!alive) return
        setNeedsSetup(auth.needsSetup)
        if (auth.me) await refresh()
      } catch {
        // السيرفر مازال ما جاوبش
      } finally {
        if (alive) setBooting(false)
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // اللغة اللي كيتفتح بيها التطبيق (تاع الجهاز ولا اختيار المستخدم) كتتصيفط للسيرفر
  // باش الإشعارات والـpush يوصاو بنفس اللغة
  useEffect(() => {
    if (!data || localeSynced.current) return
    localeSynced.current = true
    api.setLocale(locale).catch(() => {})
  }, [data, locale])

  // العملة لي ختارها المسير (من /api/bootstrap) كتطبّق على كل المبالغ
  useEffect(() => {
    if (data && isCurrency(data.currency)) setCurrency(data.currency)
  }, [data?.currency, setCurrency])

  useEffect(() => {
    if (!data) return
    // كل دقيقة كافي — التحديث كل 20 ثانية كيستهلك الداتا والبطارية بلا فايدة
    const timer = window.setInterval(() => {
      if (document.hidden) return
      refresh().catch(() => {})
    }, 60000)
    const onVisible = () => {
      if (!document.hidden) refresh().catch(() => {})
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [data?.me.id, refresh])

  // الحضور: كنصيفطو الوقت اللي قضاه المستخدم باش اللوحة تعرض شكون متصل والوقت
  useEffect(() => {
    if (!data) return
    let last = Date.now()
    const send = () => {
      const now = Date.now()
      const seconds = document.hidden ? 0 : Math.min(Math.round((now - last) / 1000), 300)
      last = now
      api.presence(seconds).catch(() => {})
    }
    const timer = window.setInterval(send, 45000)
    const onVisible = () => {
      last = Date.now()
      if (!document.hidden) send()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data?.me.id])

  useEffect(() => {
    if (view !== 'notifications' || !data || data.unread === 0) return
    api
      .markRead()
      .then(() => refresh())
      .catch(() => {})
  }, [view, data?.unread, refresh])

  const run = useCallback(
    async <T,>(key: string, action: () => Promise<T>, success?: string): Promise<T | null> => {
      setBusy(key)
      try {
        const result = await action()
        await refresh()
        if (success) notify(success)
        return result
      } catch (error) {
        notify(error instanceof ApiError ? error.message : t('app.error.generic'), 'bad')
        return null
      } finally {
        setBusy(null)
      }
    },
    [notify, refresh]
  )

  const go = (next: View) => {
    setView(next)
    window.scrollTo({ top: 0 })
  }

  const openMatch = (id: string) => {
    setMatchId(id)
    setView('detail')
  }

  if (booting) {
    return (
      <div className="splash">
        <div className="brand-mark">
          <span className="brand-ball" />
        </div>
        <h1>crino</h1>
        <span className="spinner" />
      </div>
    )
  }

  if (!data) {
    // /admin كيبقى كيدخل دغيا لشاشة الدخول (الإكستانشن كيعوّل عليها)
    const ownerPath = window.location.pathname.replace(/\/+$/, '') === '/admin'
    if (ownerPath || showAuth) {
      return (
        <Auth
          needsSetup={needsSetup}
          initialMode={authMode}
          onDone={async () => {
            await refresh()
            setNeedsSetup(false)
            setShowAuth(false)
          }}
        />
      )
    }
    return (
      <Landing
        onLogin={() => {
          setAuthMode('login')
          setShowAuth(true)
        }}
        onCreate={() => {
          setAuthMode('setup')
          setShowAuth(true)
        }}
      />
    )
  }

  // لوحة التحكم كتفتح من مسار مستقل /admin (ومنها كتفتح إكستانشن كروم)
  if (window.location.pathname.replace(/\/+$/, '') === '/admin') {
    return (
      <Suspense fallback={screenFallback}>
        <Admin
          data={data}
          onBack={() => {
            window.location.href = '/'
          }}
          onLogout={async () => {
            await api.logout().catch(() => {})
            window.location.href = '/'
          }}
        />
      </Suspense>
    )
  }

  const match = data.matches.find((entry) => entry.id === matchId)

  const navItems: { view: View; label: string; icon: string; badge?: number }[] = [
    { view: 'home', label: t('app.nav.home'), icon: 'home' },
    { view: 'matches', label: t('app.nav.matches'), icon: 'ball' },
    { view: 'money', label: t('app.nav.money'), icon: 'wallet' },
    { view: 'notifications', label: t('app.nav.notifications'), icon: 'bell', badge: data.unread },
    { view: 'profile', label: t('app.nav.profile'), icon: 'user' },
  ]

  return (
    <div className="shell">
      {view === 'home' ? (
        <Home
          data={data}
          onOpenMatch={openMatch}
          onNavigate={(next) => go(next as View)}
          onBook={async (id) => {
            const result = await run(id, () => api.book(id))
            if (result) {
              notify(result.state === 'confirmed' ? t('app.toast.booked') : t('app.toast.waitlisted'))
            }
          }}
          onCancel={async (id) => {
            await run(id, () => api.cancelBooking(id), t('app.toast.cancelBooking'))
          }}
          busy={busy}
        />
      ) : null}

      <Suspense fallback={screenFallback}>
      {view === 'matches' ? <Matches data={data} onOpen={openMatch} /> : null}

      {view === 'detail' && match ? (
        <MatchDetail
          data={data}
          match={match}
          onBack={() => go('matches')}
          onBook={async (id) => {
            const result = await run(id, () => api.book(id))
            if (result) {
              notify(result.state === 'confirmed' ? t('app.toast.booked') : t('app.toast.waitlisted'))
            }
          }}
          onCancel={async (id) => {
            await run(id, () => api.cancelBooking(id), t('app.toast.cancelBooking'))
          }}
          onTeams={async (id, assignments) => {
            await run('teams', () => api.setTeams(id, assignments), t('app.toast.teamsSaved'))
          }}
          onUpdate={async (id, body) => {
            await run('match-update', () => api.updateMatch(id, body), t('app.toast.matchUpdated'))
          }}
          onRemovePlayer={async (id, userId) => {
            await run(`remove:${userId}`, () => api.removeFromMatch(id, userId), t('app.toast.playerRemoved'))
          }}
          onDeleteMatch={async (id) => {
            const result = await run(`delete-match:${id}`, () => api.deleteMatch(id), t('app.toast.matchDeleted'))
            if (result) go('matches')
          }}
          onRsvp={async (id, status) => {
            await run(`rsvp:${id}`, () => api.rsvp(id, status), status === 'yes' ? t('app.toast.rsvpYes') : status === 'maybe' ? t('app.toast.rsvpMaybe') : t('app.toast.rsvpNo'))
          }}
          busy={busy}
        />
      ) : null}

      {view === 'money' ? (
        <Money
          data={data}
          month={month}
          onMonth={(next) => {
            setMonth(next)
            refresh(next).catch(() => notify(t('app.toast.monthFailed'), 'bad'))
          }}
          onToggle={async (subscriptionId, userId, paid) => {
            await run(`${subscriptionId}:${userId}`, () =>
              api.togglePayment({ subscriptionId, userId, month, paid })
            )
          }}
          onMarkAllPaid={async (subscriptionId, month) => {
            const result = await run('bulk', () => api.markAllPaid({ subscriptionId, month }))
            if (result) notify(result.count ? t('app.toast.bulkDone', { count: result.count }) : t('app.toast.bulkNone'))
          }}
          onAddSubscription={async (body) => {
            await run('new-sub', () => api.addSubscription(body), t('app.toast.subAdded'))
          }}
          busy={busy}
        />
      ) : null}

      {view === 'manage' ? (
        <Manage
          data={data}
          tab={manageTab}
          onTab={setManageTab}
          onCreateMatch={async (body) => {
            const result = await run('match', () => api.createMatch(body), t('app.toast.matchCreated'))
            if (result) setView('matches')
          }}
          onAddPlayer={async (name, role) => {
            return run('player', () => api.addPlayer({ name, role }))
          }}
          onUpdatePlayer={async (id, body) => {
            const result = await run(`reset:${id}`, () => api.updatePlayer(id, body), t('app.toast.playerUpdated'))
            return result ?? {}
          }}
          onAddSubscription={async (body) => {
            await run('sub', () => api.addSubscription(body), t('app.toast.subAdded'))
          }}
          onDeletePlayer={async (id) => {
            const result = await run(`delete:${id}`, () => api.deletePlayer(id), t('app.toast.playerDeleted'))
            return Boolean(result)
          }}
          onUpdateSubscription={async (id, body) => {
            const result = await run(`sub:${id}`, () => api.updateSubscription(id, body), t('app.toast.subUpdated'))
            return Boolean(result)
          }}
          onArchiveSubscription={async (id) => {
            const result = await run(`sub-del:${id}`, () => api.archiveSubscription(id), t('app.toast.subDeleted'))
            return Boolean(result)
          }}
          onNotify={async (userId, title, body) => {
            await run('notify', () => api.notify({ userId, title, body }), t('app.toast.notified'))
          }}
          onSaveReminders={async (enabled, hours) => {
            await run('reminders', () => api.saveReminders({ enabled, hours }), t('app.toast.remindersSaved'))
          }}
          onSaveCurrency={async (currency) => {
            await run('currency', () => api.saveCurrency(currency), t('app.toast.currencySaved'))
          }}
          busy={busy}
        />
      ) : null}

      {view === 'notifications' ? <Notifications data={data} /> : null}

      {view === 'profile' ? (
        <Profile
          data={data}
          busy={busy}
          onAdmin={() => {
            window.location.href = '/admin'
          }}
          onManage={() => {
            setManageTab('match')
            go('manage')
          }}
          onEnablePush={async () => {
            const status = await run('push', () => enablePush())
            if (!status) return null
            if (status === 'granted') notify(t('app.toast.pushOn'))
            else if (status === 'denied') notify(t('app.toast.pushDenied'), 'bad')
            else notify(t('app.toast.pushFailed'), 'bad')
            return status
          }}
          onChangePassword={async (current, next) => {
            await run('password', () => api.changePassword({ current, next }), t('app.toast.passwordChanged'))
          }}
          onDeleteAccount={async (password) => {
            // من بعد الحذف ما بقاتش جلسة — علاش ماشي عبر run() (اللي كيعاود bootstrap)
            setBusy('delete-account')
            try {
              await api.deleteAccount(password)
              setData(null)
              setNeedsSetup(false)
              setView('home')
            } catch (error) {
              notify(error instanceof ApiError ? error.message : t('app.error.generic'), 'bad')
            } finally {
              setBusy(null)
            }
          }}
          onLogout={async () => {
            await api.logout().catch(() => {})
            setData(null)
            setView('home')
          }}
        />
      ) : null}
      </Suspense>

      {view !== 'detail' ? (
        <nav className="nav">
          {navItems.map((item) => (
            <button
              key={item.view}
              className={`nav-item${view === item.view ? ' active' : ''}`}
              onClick={() => go(item.view)}
              aria-label={item.label}
            >
              <span className="nav-icon">
                <Icon name={item.icon} size={21} />
                {item.badge ? <span className="nav-badge">{item.badge > 9 ? '9+' : item.badge}</span> : null}
              </span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      ) : null}

      {toast ? <div className={`toast ${toast.tone}`}>{toast.text}</div> : null}
    </div>
  )
}
