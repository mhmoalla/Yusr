/** راهنماهای کوتاه زیر آیه؛ هر کدام تا وقتی می‌آید که کاربر همان حرکت را انجام بدهد. */
const ALL = ['pull', 'lift', 'whole', 'part', 'sides'] as const
export type Hint = (typeof ALL)[number]

const KEY = 'hints-left'
/** نشانه‌های کسی که پیش از آمدن KEY هم در برنامه خوانده است */
const TRACES = ['last-read', ...['pull', 'lift', 'whole', 'part', 'sides', 'swipe', 'drop'].map((name) => `learned-${name}`)]

/** این کاربر پیش از این هم در برنامه خوانده است. */
export function hasReadBefore() {
  try {
    return [KEY, ...TRACES].some((key) => localStorage.getItem(key) !== null)
  } catch {
    return false
  }
}

/**
 * راهنماهایی که این کاربر هنوز لازم دارد.
 * فهرست فقط یک بار، در اولین خواندن، ثبت می‌شود؛ پس راهنمایی که در نسخهٔ بعد اضافه شود
 * به کاربر قبلی نشان داده نمی‌شود. او حرکت تازه را در «آخرین تغییرات» و راهنمای منو می‌بیند.
 */
function left(): string[] {
  try {
    let saved = localStorage.getItem(KEY)
    if (saved === null) {
      saved = hasReadBefore() ? '' : ALL.join(',')
      localStorage.setItem(KEY, saved)
    }
    return saved.split(',')
  } catch {
    // حالت خصوصی مرورگر: کاربر هر بار تازه‌وارد حساب می‌شود
    return [...ALL]
  }
}

export function hintsLeft() {
  const names = left()
  return Object.fromEntries(ALL.map((hint) => [hint, names.includes(hint)])) as Record<Hint, boolean>
}

export function learnHint(hint: Hint) {
  const names = left()
  if (!names.includes(hint)) return
  try {
    localStorage.setItem(KEY, names.filter((name) => name !== hint).join(','))
  } catch {
    // حالت خصوصی مرورگر: راهنما دفعهٔ بعد دوباره می‌آید
  }
}
