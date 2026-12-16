export type Role = 'owner' | 'manager' | 'player'

export interface Me {
  id: string
  name: string
  code: string
  role: Role
  mustChange: boolean
  locale?: string
  clubId: string
  isAdmin: boolean
}

export interface Player {
  id: string
  name: string
  code: string
  role: Role
  createdAt: string
}

export interface Booking {
  userId: string
  name: string
  state: 'confirmed' | 'waitlist'
  team: 'A' | 'B' | null
  createdAt: string
}

export type RsvpStatus = 'yes' | 'no' | 'maybe'

export interface Rsvp {
  userId: string
  status: RsvpStatus
}

export interface Match {
  id: string
  startsAt: string
  venue: string
  note: string
  maxPlayers: number
  price: number | null
  scoreA: number | null
  scoreB: number | null
  status: 'open' | 'closed' | 'cancelled'
  createdBy: string
  createdAt: string
  bookings: Booking[]
  rsvps: Rsvp[]
}

export interface Subscription {
  id: string
  name: string
  amount: number
  period: 'monthly' | 'once'
  gate: boolean
  dueDay: number
}

export interface Payment {
  subscriptionId: string
  userId: string
  periodKey: string
  paid: boolean
}

export interface Notice {
  id: string
  kind: string
  title: string
  body: string
  createdAt: string
  read: boolean
}

export interface PaymentLogEntry {
  id: string
  subscriptionId: string
  subscriptionName: string
  userId: string
  userName: string
  periodKey: string
  amount: number
  action: 'paid' | 'unpaid'
  actorName: string
  createdAt: string
}

export interface BillingPlan {
  id: string
  name: string
  amount: number
  currency: string
  interval: 'month' | 'year'
}

export interface BillingStatus {
  enabled: boolean
  provider: 'paypal'
  environment: 'sandbox' | 'live'
  configured: boolean
  plans: BillingPlan[]
}

export interface ReminderSettings {
  enabled: boolean
  hours: number[]
}

export interface Bootstrap {
  month: string
  currency: string
  club: { id: string; name: string }
  me: Me
  players: Player[]
  matches: Match[]
  subscriptions: Subscription[]
  payments: Payment[]
  notifications: Notice[]
  unread: number
  paymentLog: PaymentLogEntry[]
  reminders: ReminderSettings
}

/* ------------------------------- Support ------------------------------- */

export interface SupportMessage {
  id: string
  ticketId: string
  fromAdmin: boolean
  body: string
  createdAt: string
}

export interface SupportTicket {
  id: string
  subject: string
  body: string
  status: 'open' | 'closed'
  createdAt: string
  updatedAt: string
}

export interface SupportPayload {
  tickets: SupportTicket[]
  messages: SupportMessage[]
}

/* ---------------------------- Admin console ---------------------------- */

export interface AdminTotals {
  users: number
  online: number
  active24: number
  seconds: number
  sessions: number
  todaySeconds: number
  tickets: number
  matches: number
  bookings: number
}

export interface AdminOverview {
  generatedAt: string
  day: string
  totals: AdminTotals
  countries: { code: string; users: number; seconds: number }[]
  daily: { day: string; seconds: number; users: number }[]
  hourly: { hour: number; seconds: number }[]
  devices: { mobile: number; tablet: number; desktop: number; unknown: number }
  top: { id: string; name: string; role: Role; seconds: number; lastSeen: string; country: string }[]
  newest: { id: string; name: string; code: string; role: Role; createdAt: string }[]
}

export interface AdminUser {
  id: string
  name: string
  code: string
  role: Role
  locale: string
  createdAt: string
  ip: string
  country: string
  city: string
  region: string
  device: string
  firstSeen: string | null
  lastSeen: string | null
  seconds: number
  sessions: number
  openTickets: number
  online: boolean
}

export interface AdminUserDetail {
  user: { id: string; name: string; code: string; role: Role; locale: string; createdAt: string }
  presence: {
    ip: string
    country: string
    city: string
    region: string
    device: string
    firstSeen: string | null
    lastSeen: string | null
    seconds: number
    sessions: number
    online: boolean
  }
  daily: { day: string; seconds: number }[]
  tickets: { id: string; subject: string; status: 'open' | 'closed'; createdAt: string; updatedAt: string }[]
  bookings: number
  confirmed: number
}

export interface AdminTicket {
  id: string
  userId: string
  userName: string
  locale: string
  subject: string
  body: string
  status: 'open' | 'closed'
  createdAt: string
  updatedAt: string
  messages: { id: string; fromAdmin: boolean; body: string; createdAt: string }[]
}

/* ------------------------------- Ads ---------------------------------- */

export type AdSlotKey = 'home' | 'matches' | 'match' | 'money' | 'manage' | 'profile' | 'notices'

export interface AdBanner {
  id: string
  title: string
  image: string
  link: string
}

export interface AdsenseConfig {
  enabled: boolean
  client: string
  slots: Record<AdSlotKey, string>
}

export interface AdsConfig {
  enabled: boolean
  slots: Partial<Record<AdSlotKey, AdBanner[]>>
  adsense: AdsenseConfig
}

export interface AdminAd {
  id: string
  title: string
  imageUrl: string
  linkUrl: string
  slot: AdSlotKey
  active: boolean
  impressions: number
  clicks: number
  createdAt: string
}
