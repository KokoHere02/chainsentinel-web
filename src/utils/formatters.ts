type LocaleInput = string | null | undefined

type DateTimeFormatOptions = {
  locale?: LocaleInput
  fallback?: string
} & Intl.DateTimeFormatOptions

type NumberFormatOptions = {
  locale?: LocaleInput
  fallback?: string
} & Intl.NumberFormatOptions

type PercentFormatOptions = {
  locale?: LocaleInput
  fallback?: string
  isRatio?: boolean
  minimumFractionDigits?: number
  maximumFractionDigits?: number
}

function resolveLocale(locale?: LocaleInput) {
  if (locale && locale.trim()) return locale
  if (typeof navigator !== 'undefined' && navigator.language) return navigator.language
  return 'en-US'
}

function normalizeNumericDateValue(value: number) {
  if (Math.abs(value) < 1e12) return value * 1000
  return value
}

function toDate(value: unknown) {
  if (value instanceof Date) return value
  if (typeof value === 'number' && Number.isFinite(value)) {
    return new Date(normalizeNumericDateValue(value))
  }
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return null
    const numeric = Number(trimmed)
    if (Number.isFinite(numeric) && /^\d+(\.\d+)?$/.test(trimmed)) {
      return new Date(normalizeNumericDateValue(numeric))
    }
    return new Date(trimmed)
  }
  return null
}

export function formatDateTime(value: unknown, options: DateTimeFormatOptions = {}) {
  const { locale, fallback = '--', ...rest } = options

  if (value === null || value === undefined || value === '') return fallback
  const date = toDate(value)
  if (!date || Number.isNaN(date.getTime())) return String(value)

  const hasExplicitParts = [
    'weekday',
    'era',
    'year',
    'month',
    'day',
    'hour',
    'minute',
    'second',
    'timeZoneName',
    'dateStyle',
    'timeStyle',
  ].some((key) => key in rest)

  const defaultParts: Intl.DateTimeFormatOptions = hasExplicitParts
    ? {}
    : {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }

  return new Intl.DateTimeFormat(resolveLocale(locale), {
    ...defaultParts,
    ...rest,
  }).format(date)
}

export function formatNumber(value: unknown, options: NumberFormatOptions = {}) {
  const { locale, fallback = '--', ...rest } = options
  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed)) return fallback
  return new Intl.NumberFormat(resolveLocale(locale), rest).format(parsed)
}

export function formatPercent(value: unknown, options: PercentFormatOptions = {}) {
  const {
    locale,
    fallback = '--',
    isRatio = false,
    minimumFractionDigits = 0,
    maximumFractionDigits = 1,
  } = options

  const parsed = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(parsed)) return fallback
  const target = isRatio ? parsed : parsed / 100

  return new Intl.NumberFormat(resolveLocale(locale), {
    style: 'percent',
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(target)
}
