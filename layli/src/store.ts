export type Baby = { name: string; birthdate: string }
export type Nap = { id: string; start: string; end: string | null; kind: 'nap' | 'night' }
export type Feed = { id: string; at: string }
export type LogEvent = {
  id: string
  at: string
  kind: 'bottle' | 'nurse' | 'solid' | 'diaper-wet' | 'diaper-dirty' | 'temp' | 'bath' | 'nightwake'
  value?: number
}
export type Store = { baby: Baby; naps: Nap[]; feeds: Feed[]; diapers?: Feed[]; events?: LogEvent[]; duty: 'mom' | 'dad' }

const KEY = 'layli-data-v1'

export function uid() {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
}

export function loadStore(): Store | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Store) : null
  } catch {
    return null
  }
}

export function saveStore(s: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    // التخزين ممتلئ/ممنوع: نتجاهل بهدوء
  }
}

export function clearStoreData() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // ignore
  }
}

export function ageMonths(birthdate: string, at = new Date()): number {
  const b = new Date(birthdate)
  if (Number.isNaN(b.getTime())) return 0
  const ms = at.getTime() - b.getTime()
  return Math.max(0, ms / (30.44 * 24 * 3600 * 1000))
}

export type WakeBand = { to: number; labelAr: string; wwMin: number; wwMax: number; napsTypical: number }
export const WAKE_BANDS: WakeBand[] = [
  { to: 1, labelAr: '0–1 شهر', wwMin: 45, wwMax: 75, napsTypical: 5 },
  { to: 2, labelAr: '1–2 أشهر', wwMin: 60, wwMax: 90, napsTypical: 4 },
  { to: 4, labelAr: '2–4 أشهر', wwMin: 90, wwMax: 120, napsTypical: 3 },
  { to: 6, labelAr: '4–6 أشهر', wwMin: 120, wwMax: 150, napsTypical: 3 },
  { to: 9, labelAr: '6–9 أشهر', wwMin: 150, wwMax: 180, napsTypical: 2 },
  { to: 12, labelAr: '9–12 شهر', wwMin: 180, wwMax: 210, napsTypical: 2 },
  { to: 18, labelAr: '12–18 شهر', wwMin: 210, wwMax: 240, napsTypical: 2 },
  { to: 24, labelAr: '18–24 شهر', wwMin: 240, wwMax: 300, napsTypical: 1 },
  { to: 36, labelAr: '2–3 سنوات', wwMin: 300, wwMax: 360, napsTypical: 1 },
  { to: 999, labelAr: '+3 سنوات', wwMin: 360, wwMax: 420, napsTypical: 1 },
]

export function wakeBand(ageMo: number): WakeBand {
  return WAKE_BANDS.find((b) => ageMo < b.to) || WAKE_BANDS[WAKE_BANDS.length - 1]
}

export function isSameDay(d: Date, ref: Date) {
  return d.getFullYear() === ref.getFullYear() && d.getMonth() === ref.getMonth() && d.getDate() === ref.getDate()
}

export function currentNap(naps: Nap[]): Nap | null {
  const open = naps.filter((n) => !n.end)
  if (!open.length) return null
  return open.sort((a, b) => +new Date(b.start) - +new Date(a.start))[0]
}

export function lastWakeEnd(naps: Nap[], now = new Date()): Date {
  const ended = naps.filter((n) => n.end && +new Date(n.end) <= +now)
  if (ended.length) {
    return new Date(Math.max(...ended.map((n) => +new Date(n.end as string))))
  }
  // لا سجل: نفترض الاستيقاظ على 7:00 اليوم
  const d = new Date(now)
  d.setHours(7, 0, 0, 0)
  return d
}

export function nextNapTarget(baby: Baby, naps: Nap[], now = new Date()): Date {
  const band = wakeBand(ageMonths(baby.birthdate, now))
  const mid = (band.wwMin + band.wwMax) / 2
  return new Date(+lastWakeEnd(naps, now) + mid * 60000)
}

export function todayStats(store: Store, now = new Date()) {
  let dayMin = 0
  let nightMin = 0
  let napsToday = 0
  for (const n of store.naps) {
    const start = new Date(n.start)
    const end = n.end ? new Date(n.end) : now
    if (!isSameDay(start, now) && !(n.end && isSameDay(new Date(n.end), now))) continue
    const mins = Math.max(0, Math.round((+end - +start) / 60000))
    if (n.kind === 'nap') {
      dayMin += mins
      napsToday++
    } else {
      nightMin += mins
    }
  }
  const feedsToday = store.feeds.filter((f) => isSameDay(new Date(f.at), now)).length
  const diapersToday = (store.diapers || []).filter((f) => isSameDay(new Date(f.at), now)).length
  const counts: Record<string, number> = {}
  for (const e of store.events || []) {
    if (isSameDay(new Date(e.at), now)) counts[e.kind] = (counts[e.kind] || 0) + 1
  }
  return { dayMin, nightMin, napsToday, feedsToday, diapersToday, counts }
}

/** موعد النوم الليلي المقترح: آخر نهاية قيلولة + أقصى نافذة يقظة */
export function suggestedBedtime(baby: Baby, naps: Nap[], now = new Date()): Date {
  const band = wakeBand(ageMonths(baby.birthdate, now))
  return new Date(+lastWakeEnd(naps, now) + band.wwMax * 60000)
}

/** ملخص آخر 7 أيام: لكل يوم مجموع نهار/ليل */
export function weeklyTotals(store: Store, now = new Date()) {
  const days: { label: string; dayMin: number; nightMin: number }[] = []
  for (let d = 6; d >= 0; d--) {
    const day = new Date(now)
    day.setDate(now.getDate() - d)
    let dayMin = 0
    let nightMin = 0
    for (const n of store.naps) {
      const start = new Date(n.start)
      const end = n.end ? new Date(n.end) : now
      if (!isSameDay(start, day) && !(n.end && isSameDay(new Date(n.end), day))) continue
      const mins = Math.max(0, Math.round((+end - +start) / 60000))
      if (n.kind === 'nap') dayMin += mins
      else nightMin += mins
    }
    days.push({
      label: day.toLocaleDateString([], { weekday: 'narrow' }),
      dayMin,
      nightMin,
    })
  }
  return days
}

/** مراحل الانحدار القريبة (4، 8، 12، 18 شهر) — تنبيه قبلها بأسبوعين وبعدها بأسبوعين */
export function regressionSoon(ageMo: number): boolean {
  return [4, 8, 12, 18].some((m) => Math.abs(ageMo - m) <= 0.5)
}

export function fmtDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  return h > 0 ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

export function fmtTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}
