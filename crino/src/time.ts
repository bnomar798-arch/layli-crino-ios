// الجزائر دايمة UTC+1 (ما كاينش توقيت صيفي)، حسبنا بها يدوياً باش ما نعولوش على Intl
const ALGIERS_OFFSET = 60 * 60 * 1000

export function algiersParts(iso: string | number | Date) {
  const date = new Date(iso)
  const shifted = new Date(date.getTime() + ALGIERS_OFFSET)
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hours: shifted.getUTCHours(),
    minutes: shifted.getUTCMinutes(),
    weekday: shifted.getUTCDay(),
  }
}

export function shiftMonth(key: string, delta: number) {
  const [year, month] = key.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1 + delta, 1))
  return date.toISOString().slice(0, 7)
}

export function todayKey() {
  const parts = algiersParts(new Date())
  return `${parts.year}-${String(parts.month).padStart(2, '0')}`
}

export function todayDay() {
  return algiersParts(new Date()).day
}
