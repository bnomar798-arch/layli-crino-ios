import { t } from './i18n'

// داخل تطبيق Capacitor الأصلي الـ API على خادم الإنتاج؛
// فالمتصفح نفسه (نفس الأصل) بلا بادئة.
import { isNativeApp } from './native'
import type {
  AdminAd,
  AdminOverview,
  AdminTicket,
  AdminUser,
  AdminUserDetail,
  AdsConfig,
  AdsenseConfig,
  AdSlotKey,
  BillingStatus,
  Bootstrap,
  RsvpStatus,
  SupportPayload,
} from './types'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

// الدومين الرسمي، وبديل workers.dev إلا فشل الاتصال (DNS/شبكة) — كنتذكر الاختيار
const NATIVE_HOSTS = ['https://crino.dpdns.org', 'https://crino.omarbnn798.workers.dev']
const HOST_KEY = 'crino-api-host'
const TOKEN_KEY = 'crino-session-token'
const REQUEST_TIMEOUT = 8000

function readStorage(key: string): string {
  try {
    return localStorage.getItem(key) || ''
  } catch {
    return ''
  }
}

function writeStorage(key: string, value: string) {
  try {
    if (value) localStorage.setItem(key, value)
    else localStorage.removeItem(key)
  } catch {
    /* ignore */
  }
}

let currentHost = (() => {
  const saved = readStorage(HOST_KEY)
  return saved && NATIVE_HOSTS.includes(saved) ? saved : NATIVE_HOSTS[0]
})()

// فالتطبيق الأصلي الجلسة كتتسجل كـ token محلي (Authorization: Bearer) عوض الكوكي،
// حيت WebView كيبلوكي كوكي الطرف الثالث. المتصفح كيبقى على الكوكي العادي.
function nativeToken(): string {
  return isNativeApp() ? readStorage(TOKEN_KEY) : ''
}

function storeNativeToken(token: string) {
  if (isNativeApp()) writeStorage(TOKEN_KEY, token)
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const native = isNativeApp()
  const token = nativeToken()
  // فالتطبيق الأصلي كنجربو الدومين الرسمي، وإلا فشل الاتصال كندوزو للبديل
  const hosts = native ? [currentHost, ...NATIVE_HOSTS.filter((h) => h !== currentHost)] : ['']
  let lastError: unknown = null
  for (const host of hosts) {
    // مهلة خاصة بكل دومين (بلا AbortSignal.timeout حيت ماشي مدعوم فكل WebView قديم)
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT)
    try {
      const headers: Record<string, string> = {}
      if (init?.body) headers['content-type'] = 'application/json'
      if (token) headers.authorization = `Bearer ${token}`
      if (native) headers['x-crino-client'] = 'native'
      const response = await fetch(host + path, {
        ...init,
        credentials: 'include',
        headers,
        signal: controller.signal,
      })
      const text = await response.text()
      let payload: any = {}
      let parsed = true
      try {
        payload = text ? JSON.parse(text) : {}
      } catch {
        parsed = false
      }
      if (!response.ok) {
        // صفحة HTML/خطأ Cloudflare (403/5xx) = مشكل دومين، نجربو البديل
        if (!parsed && (response.status === 403 || response.status >= 500)) {
          throw new TypeError('bad gateway')
        }
        throw new ApiError((parsed && payload && payload.error) || t('common.error'), response.status)
      }
      if (!parsed) throw new TypeError('invalid response')
      if (payload && typeof payload.token === 'string' && payload.token) {
        storeNativeToken(payload.token)
      }
      if (host && host !== currentHost) {
        currentHost = host
        writeStorage(HOST_KEY, host)
      }
      return payload as T
    } catch (error) {
      // أخطاء الشبكة/المهلة/رد غير صالح → نجربو الدومين البديل
      if (error instanceof ApiError) throw error
      lastError = error
    } finally {
      clearTimeout(timer)
    }
  }
  throw lastError || new TypeError('network error')
}

export const api = {
  auth: () => request<{ needsSetup: boolean; me: Bootstrap['me'] | null }>('/api/auth'),

  // تحدي التسجيل (proof of work) — كيتحل فالمتصفح قبل إنشاء الفريق
  setupChallenge: () =>
    request<{ id: string; difficulty: number; expiresIn: number }>('/api/setup/challenge'),

  setup: (body: {
    name: string
    code: string
    password: string
    clubName?: string
    trap?: string
    pow: { id: string; nonce: string }
  }) => request<{ ok: true; token?: string }>('/api/setup', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { code: string; password: string }) =>
    request<{ ok: true; token?: string }>('/api/login', { method: 'POST', body: JSON.stringify(body) }),

  logout: async () => {
    try {
      return await request<{ ok: true }>('/api/logout', { method: 'POST' })
    } finally {
      storeNativeToken('')
    }
  },

  bootstrap: (month?: string) =>
    request<Bootstrap>(`/api/bootstrap${month ? `?month=${month}` : ''}`),

  changePassword: (body: { current: string; next: string }) =>
    request<{ ok: true }>('/api/account/password', { method: 'POST', body: JSON.stringify(body) }),

  setLocale: (locale: string) =>
    request<{ ok: true; locale: string }>('/api/account/locale', {
      method: 'POST',
      body: JSON.stringify({ locale }),
    }),

  updateProfile: (body: { name: string }) =>
    request<{ ok: true }>('/api/account/profile', { method: 'POST', body: JSON.stringify(body) }),

  // حذف الحساب الذاتي (GDPR) — كيطلب كلمة السر
  deleteAccount: (password: string) =>
    request<{ ok: true }>('/api/account', { method: 'DELETE', body: JSON.stringify({ password }) }),

  addPlayer: (body: { name: string; role?: 'player' | 'manager' }) =>
    request<{ ok: true; name: string; code: string; password: string }>('/api/players', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  updatePlayer: (id: string, body: Record<string, unknown>) =>
    request<{ ok: true; code?: string; password?: string }>(`/api/players/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  deletePlayer: (id: string) => request<{ ok: true }>(`/api/players/${id}`, { method: 'DELETE' }),

  createMatch: (body: {
    startsAt: string
    maxPlayers: number
    venue?: string
    note?: string
    price?: number | null
  }) => request<{ ok: true; id: string }>('/api/matches', { method: 'POST', body: JSON.stringify(body) }),

  updateMatch: (id: string, body: Record<string, unknown>) =>
    request<{ ok: true }>(`/api/matches/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  deleteMatch: (id: string) => request<{ ok: true }>(`/api/matches/${id}`, { method: 'DELETE' }),

  removeFromMatch: (id: string, userId: string) =>
    request<{ ok: true }>(`/api/matches/${id}/remove`, { method: 'POST', body: JSON.stringify({ userId }) }),

  book: (id: string) => request<{ ok: true; state: string }>(`/api/matches/${id}/book`, { method: 'POST' }),

  cancelBooking: (id: string) =>
    request<{ ok: true; promoted: string | null }>(`/api/matches/${id}/cancel-booking`, { method: 'POST' }),

  setTeams: (id: string, assignments: { userId: string; team: 'A' | 'B' | null }[]) =>
    request<{ ok: true }>(`/api/matches/${id}/teams`, {
      method: 'POST',
      body: JSON.stringify({ assignments }),
    }),

  rsvp: (id: string, status: RsvpStatus) =>
    request<{ ok: true; status: RsvpStatus }>(`/api/matches/${id}/rsvp`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  addSubscription: (body: {
    name: string
    amount: number
    period: 'monthly' | 'once'
    gate?: boolean
    dueDay?: number
  }) => request<{ ok: true }>('/api/subscriptions', { method: 'POST', body: JSON.stringify(body) }),

  updateSubscription: (id: string, body: { amount?: number; dueDay?: number; gate?: boolean; archived?: boolean }) =>
    request<{ ok: true }>(`/api/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),

  archiveSubscription: (id: string) =>
    request<{ ok: true }>(`/api/subscriptions/${id}`, { method: 'PATCH', body: JSON.stringify({ archived: true }) }),

  togglePayment: (body: { subscriptionId: string; userId: string; month: string; paid: boolean }) =>
    request<{ ok: true; paid: boolean }>('/api/payments', { method: 'POST', body: JSON.stringify(body) }),

  markAllPaid: (body: { subscriptionId: string; month: string }) =>
    request<{ ok: true; count: number }>('/api/payments/bulk', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  saveCurrency: (currency: string) =>
    request<{ ok: true; currency: string }>('/api/settings/currency', {
      method: 'POST',
      body: JSON.stringify({ currency }),
    }),

  saveReminders: (body: { enabled: boolean; hours: number[] }) =>
    request<{ ok: true; enabled: boolean; hours: number[] }>('/api/settings/reminders', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  notify: (body: { userId: string; title: string; body: string }) =>
    request<{ ok: true; sent: number }>('/api/notify', { method: 'POST', body: JSON.stringify(body) }),

  markRead: () => request<{ ok: true }>('/api/notifications/read', { method: 'POST' }),

  pushKey: () => request<{ key: string }>('/api/push/key'),

  pushSubscribe: (body: { endpoint: string; keys: { p256dh: string; auth: string } }) =>
    request<{ ok: true }>('/api/push/subscribe', { method: 'POST', body: JSON.stringify(body) }),

  // الاشتراك فالتطبيق — scaffold، الخلاص مطفي دابا (PayPal sandbox)
  billingStatus: () => request<BillingStatus>('/api/billing/status'),

  billingCheckout: () =>
    request<{ ok: true; id: string; approveUrl: string | null }>('/api/billing/checkout', { method: 'POST' }),

  pushUnsubscribe: (endpoint: string) =>
    request<{ ok: true }>('/api/push/unsubscribe', {
      method: 'POST',
      body: JSON.stringify({ endpoint }),
    }),

  // حضور المستخدم: الوقت المقضي فالتطبيق (كل 45 ثانية)
  presence: (seconds: number) =>
    request<{ ok: true }>('/api/presence', { method: 'POST', body: JSON.stringify({ seconds }) }),

  // الدعم من داخل التطبيق
  supportList: () => request<SupportPayload>('/api/support'),

  supportCreate: (body: { subject: string; body: string }) =>
    request<{ ok: true; id: string }>('/api/support', { method: 'POST', body: JSON.stringify(body) }),

  // لوحة التحكم (المسير الأول فقط)
  adminOverview: () => request<AdminOverview>('/api/admin/overview'),

  adminUsers: () => request<{ users: AdminUser[] }>('/api/admin/users'),

  adminUser: (id: string) => request<AdminUserDetail>(`/api/admin/users/${id}`),

  adminTickets: () => request<{ tickets: AdminTicket[] }>('/api/admin/tickets'),

  adminReply: (id: string, body: string) =>
    request<{ ok: true }>(`/api/admin/tickets/${id}/reply`, {
      method: 'POST',
      body: JSON.stringify({ body }),
    }),

  adminTicketStatus: (id: string, status: 'open' | 'closed') =>
    request<{ ok: true; status: string }>(`/api/admin/tickets/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    }),

  adminExport: () => '/api/admin/export',

  // إعلانات الرعاة (بانرات من لوحة التحكم)
  ads: () => request<AdsConfig>('/api/ads'),

  adClickUrl: (id: string) => `/api/ads/c/${id}`,

  adView: (id: string) =>
    fetch((isNativeApp() ? currentHost : '') + '/api/ads/v', {
      method: 'POST',
      credentials: 'include',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
      keepalive: true,
    })
      .then(() => undefined)
      .catch(() => undefined),

  adminAds: () => request<{ ads: AdminAd[]; adsense: AdsenseConfig }>('/api/admin/ads'),

  adminAdsenseSave: (body: { client: string; slots: Record<AdSlotKey, string> }) =>
    request<{ ok: true; adsense: AdsenseConfig }>('/api/admin/adsense', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  adminAdCreate: (body: { title: string; image: string; link: string; slot: AdSlotKey }) =>
    request<{ ok: true; id: string }>('/api/admin/ads', { method: 'POST', body: JSON.stringify(body) }),

  adminAdStatus: (id: string, active: boolean) =>
    request<{ ok: true; active: boolean }>(`/api/admin/ads/${id}/status`, {
      method: 'POST',
      body: JSON.stringify({ active }),
    }),

  adminAdDelete: (id: string) => request<{ ok: true }>(`/api/admin/ads/${id}`, { method: 'DELETE' }),
}

// تنسيق التواريخ والعملة كيتحسب حسب اللغة اللي مختارة (i18n)
export {
  dayCount,
  dayMonthLabel,
  formatDate,
  formatDateTime,
  formatTime,
  monthLabel,
  monthName,
  monthShort,
  money,
  relativeTime,
} from './i18n'
export { shiftMonth, todayDay, todayKey } from './time'

export function initials(name: string) {
  const parts = name.trim().split(/\s+/)
  return (parts[0]?.[0] || '?') + (parts[1]?.[0] || '')
}

export function avatarHue(name: string) {
  let hash = 0
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) % 360
  return hash
}
