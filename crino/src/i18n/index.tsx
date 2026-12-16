import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import arJson from './ar.json'
import frJson from './fr.json'
import enJson from './en.json'
import deJson from './de.json'
import esJson from './es.json'
import { algiersParts } from '../time'

export type Locale = 'ar' | 'fr' | 'en' | 'de' | 'es'
export type Dir = 'rtl' | 'ltr'

type Catalog = {
  label: string
  dir: Dir
  nf: string
  months: string[]
  weekdays: string[]
  weekdaysShort: string[]
  strings: Record<string, string>
}

export const LOCALES: Locale[] = ['ar', 'fr', 'en', 'de', 'es']

const CATALOGS: Record<Locale, Catalog> = {
  ar: arJson as unknown as Catalog,
  fr: frJson as unknown as Catalog,
  en: enJson as unknown as Catalog,
  de: deJson as unknown as Catalog,
  es: esJson as unknown as Catalog,
}

export type Currency = 'DZD' | 'TND' | 'MAD' | 'EGP' | 'SAR' | 'AED' | 'EUR' | 'USD'
export const CURRENCIES: Currency[] = ['DZD', 'TND', 'MAD', 'EGP', 'SAR', 'AED', 'EUR', 'USD']
export const DEFAULT_CURRENCY: Currency = 'DZD'

const STORAGE_KEY = 'crino-locale'
let activeLocale: Locale = 'ar'
let activeCurrency: Currency = DEFAULT_CURRENCY

function isLocale(value: unknown): value is Locale {
  return LOCALES.includes(value as Locale)
}

// لغة الجهاز: كانتخدم بها أول مرة قبل ما يختار المستخدم
function deviceLocale(): Locale {
  const candidates = [navigator.language, ...(navigator.languages || [])]
  for (const raw of candidates) {
    if (!raw) continue
    const base = String(raw).toLowerCase().split('-')[0]
    if (LOCALES.includes(base as Locale)) return base as Locale
  }
  return 'ar'
}

export function readStoredLocale(): Locale {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (isLocale(saved)) return saved
  } catch {
    // المتصفح كيمنع التخزين
  }
  // ما كاين حتى اختيار محفوظ: كنبداو بلغة الجهاز
  return deviceLocale()
}

export function currentLocale(): Locale {
  return activeLocale
}

export function localeDir(locale: Locale = activeLocale): Dir {
  return CATALOGS[locale].dir
}

// سمية اللغة بلغتها (العربية، Français...) باش تبان فالسيليكتور
export function localeLabel(locale: Locale = activeLocale): string {
  return CATALOGS[locale].label
}

// الترجمة: مفتاح + متغيرات ({name}، {count}...). إلا ما لقيناش المفتاح كنرجعو للعربية.
export function t(key: string, vars?: Record<string, string | number>): string {
  const catalog = CATALOGS[activeLocale] ?? CATALOGS.ar
  let text = catalog.strings[key] ?? CATALOGS.ar.strings[key] ?? key
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.split(`{${name}}`).join(String(value))
    }
  }
  return text
}

export function months(): string[] {
  return CATALOGS[activeLocale].months
}

export function weekdaysShort(): string[] {
  return CATALOGS[activeLocale].weekdaysShort
}

export function monthName(key: string) {
  const month = Number(key.split('-')[1]) || 1
  return months()[month - 1]
}

export function monthShort(iso: string) {
  return months()[algiersParts(iso).month - 1]
}

export function monthLabel(key: string) {
  const [year, month] = key.split('-').map(Number)
  return `${months()[(month || 1) - 1]} ${year}`
}

// التاريخ كامل: «5 ديسمبر 2026»
export function dayMonthLabel(day: number, key: string) {
  const [year, month] = key.split('-').map(Number)
  return `${day} ${months()[(month || 1) - 1]} ${year}`
}

export function formatDate(iso: string) {
  const parts = algiersParts(iso)
  return `${CATALOGS[activeLocale].weekdays[parts.weekday]} ${parts.day} ${months()[parts.month - 1]}`
}

export function formatTime(iso: string) {
  const parts = algiersParts(iso)
  return `${String(parts.hours).padStart(2, '0')}:${String(parts.minutes).padStart(2, '0')}`
}

// التاريخ والوقت كاملين: «5 ديسمبر 2026 — 14:32»
export function formatDateTime(iso: string) {
  const parts = algiersParts(iso)
  return `${parts.day} ${months()[parts.month - 1]} ${parts.year} — ${formatTime(iso)}`
}

// عداد الأيام: «نهار واحد»، «نهارين»، «3 أيام»، «2 jours»...
export function dayCount(days: number) {
  if (activeLocale === 'ar') {
    if (days === 1) return 'نهار واحد'
    if (days === 2) return 'نهارين'
    if (days >= 3 && days <= 10) return `${days} أيام`
    return `${days} يوم`
  }
  if (activeLocale === 'fr') return days <= 1 ? `${days} jour` : `${days} jours`
  if (activeLocale === 'de') return days <= 1 ? `${days} Tag` : `${days} Tage`
  if (activeLocale === 'es') return days <= 1 ? `${days} día` : `${days} días`
  return days <= 1 ? `${days} day` : `${days} days`
}

export function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const minutes = Math.round(diff / 60000)
  if (minutes < 1) return t('common.now')
  if (minutes < 60) return t('common.minutesAgo', { n: minutes })
  const hours = Math.round(minutes / 60)
  if (hours < 24) return t('common.hoursAgo', { n: hours })
  const days = Math.round(hours / 24)
  if (days === 1) return t('common.yesterday')
  if (days < 30) return t('common.daysAgo', { n: days })
  return formatDate(iso)
}

export function isCurrency(value: unknown): value is Currency {
  return CURRENCIES.includes(value as Currency)
}

export function currentCurrency(): Currency {
  return activeCurrency
}

// العملة كتجي من إعدادات المسير، والرمز كيتبدل حسب اللغة (دج / DA / DZD)
export function money(amount: number) {
  const formatted = new Intl.NumberFormat(CATALOGS[activeLocale].nf).format(amount)
  return `${formatted} ${t(`currency.${activeCurrency}`)}`
}

function applyToDocument(locale: Locale) {
  if (typeof document === 'undefined') return
  document.documentElement.lang = locale
  document.documentElement.dir = localeDir(locale)
}

type I18nValue = {
  locale: Locale
  dir: Dir
  currency: Currency
  setLocale: (locale: Locale) => void
  setCurrency: (currency: Currency) => void
  t: typeof t
}

const I18nContext = createContext<I18nValue>({
  locale: activeLocale,
  dir: localeDir(),
  currency: DEFAULT_CURRENCY,
  setLocale: () => {},
  setCurrency: () => {},
  t,
})

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(readStoredLocale)
  const [currency, setCurrencyState] = useState<Currency>(DEFAULT_CURRENCY)
  // كنحيّنو اللغة والعملة الحالية قبل ما يتصوّرو المكونات باش التنسيق يرجع صحيح
  activeLocale = locale
  activeCurrency = currency

  useEffect(() => {
    activeLocale = locale
    applyToDocument(locale)
  }, [locale])

  const setLocale = useCallback((next: Locale) => {
    activeLocale = next
    applyToDocument(next)
    setLocaleState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // المتصفح كيمنع التخزين
    }
  }, [])

  const setCurrency = useCallback((next: Currency) => {
    activeCurrency = next
    setCurrencyState(next)
  }, [])

  const value = useMemo<I18nValue>(
    () => ({ locale, dir: localeDir(locale), currency, setLocale, setCurrency, t }),
    [locale, currency, setLocale, setCurrency]
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  return useContext(I18nContext)
}

export function useT() {
  return useContext(I18nContext).t
}
