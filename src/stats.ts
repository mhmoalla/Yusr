import { inApp } from './outside'
import { pageShare } from './quran'

/**
 * آمار بی‌نام خواندن، برای صفحهٔ «رتبه‌بندی». کد سمت سرور در server/stats.gs است.
 * فقط یک شناسهٔ تصادفی و جمع صفحه و آیهٔ هر روز فرستاده می‌شود؛ نه نام، نه این‌که کدام سوره خوانده شده.
 */

/** نشانی سرور در ‎.env.production است؛ تا خالی باشد چیزی ثبت و فرستاده نمی‌شود و گزینهٔ منو هم نمی‌آید. */
const SERVER: string = import.meta.env.VITE_STATS ?? ''
export const hasStats = !!SERVER

const KEY = 'reading-stats'
/** این هفته و هفتهٔ پیش را می‌پوشاند؛ بیشتر از این را سرور هم نمی‌پذیرد. */
const KEEP_DAYS = 14

interface Saved {
  id: string
  /** جمع هر روز: صفحه و آیه */
  days: Record<string, [pages: number, ayahs: number]>
  /** تعداد آیه‌ای که از هر روز به سرور رسیده است */
  sent: Record<string, number>
  /** آیه‌هایی که امروز شمرده شده‌اند؛ رفت‌وبرگشت روی یک صفحه دو بار حساب نمی‌شود. */
  today: { day: number; ayahs: string[] }
  /** از این روز همهٔ خواندن‌ها در days مانده است. نسخهٔ اول روزهای فرستاده‌شده را پاک می‌کرد. */
  since?: number
}

export type Row = [rank: number, ayahs: number]
/** جای این کاربر میان کسانی که این هفته خوانده‌اند */
export interface Place {
  rank: number
  of: number
  ayahs: number
  /** چند آیه تا هم‌رتبه شدن با نفر بالاتر مانده است */
  gap: number
  /** چند نفر دیگر درست همین‌قدر خوانده‌اند */
  ties: number
}
export interface Stats {
  /** همهٔ کسانی که تا حالا آمده‌اند */
  readers: number
  /** ۱۴ روز آخر: روز و تعداد نفر */
  chart: [day: number, readers: number][]
  /** پنج نفر اول این هفته. تا server/stats.gs تازه منتشر نشود، این و سه فیلد بعدی در جواب نیست. */
  top?: Row[]
  /** کسانی که این هفته خوانده‌اند */
  readersNow?: number
  /** آیه‌های نفر اول هفتهٔ پیش */
  lastTop?: number | null
}
export interface Answer {
  stats: Stats
  me?: { ayah?: Place | null; /** نفر اول هفتهٔ پیش بود */ wasFirst?: boolean } | null
}

const dayNumber = (time: number) => Number(new Date(time).toISOString().slice(0, 10).replaceAll('-', ''))
/** روز به وقت تهران، مثل 20261228 */
const TEHRAN = 3.5 * 3_600_000
const dayBefore = (days: number) => dayNumber(Date.now() + TEHRAN - days * 86_400_000)

function read(): Saved | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (saved?.id && saved.days && saved.sent && saved.today) return saved
  } catch {
    // دادهٔ خراب یا حالت خصوصی مرورگر
  }
}

/** یک تغییر را روی آخرین دادهٔ ذخیره‌شده می‌نویسد. در حالت خصوصی مرورگر هیچ کاری نمی‌کند. */
function update(change: (saved: Saved) => void) {
  try {
    const random = crypto.getRandomValues(new Uint8Array(16))
    const saved = read() ?? {
      id: 'y' + [...random].map((n) => n.toString(16).padStart(2, '0')).join(''),
      days: {},
      sent: {},
      today: { day: 0, ayahs: [] },
      since: 0,
    }
    saved.since ??= dayBefore(0)
    change(saved)
    localStorage.setItem(KEY, JSON.stringify(saved))
  } catch {
    // بی‌حافظه، آماری هم نیست
  }
}

/** آیه‌های from تا to خوانده شدند. */
export function countRead(surah: number, from: number, to: number) {
  if (!hasStats) return
  update((saved) => {
    const day = dayBefore(0)
    if (saved.today.day !== day) saved.today = { day, ayahs: [] }
    const total = (saved.days[day] ??= [0, 0])
    for (let ayah = from; ayah <= to; ayah++) {
      const key = `${surah}:${ayah}`
      if (saved.today.ayahs.includes(key)) continue
      saved.today.ayahs.push(key)
      total[0] += pageShare(surah, ayah)
      total[1]++
    }
  })
}

/** خواندنِ همین دستگاه در این هفته (۰) یا هفتهٔ پیش (۱)، از شنبه؛ اگر همهٔ آن هفته در گوشی نباشد، هیچ */
export function weekRead(ago: 0 | 1) {
  const saved = read()
  const start = ((new Date(Date.now() + TEHRAN).getUTCDay() + 1) % 7) + ago * 7
  if (!saved || (saved.since ?? dayBefore(0)) > dayBefore(start)) return
  const all = Array.from({ length: 7 }, (_, i) => saved.days[dayBefore(start - i)]?.[1] ?? 0)
  return { ayahs: all.reduce((sum, n) => sum + n, 0), days: all.filter(Boolean).length }
}

/** آیه‌هایی که امروز روی همین دستگاه شمرده شده‌اند */
export const todayAyahs = () => read()?.days[dayBefore(0)]?.[1] ?? 0

const unsent = (saved?: Saved) =>
  Object.entries(saved?.days ?? {}).filter(([day, [, ayahs]]) => saved!.sent[day] !== ayahs)

/** آنچه هنوز نرسیده را می‌فرستد؛ اگر stats باشد، آمار و رتبهٔ همین خواننده را هم می‌گیرد. */
async function send(stats: boolean): Promise<Answer> {
  const saved = read()
  const days = unsent(saved)
  const response = await fetch(
    SERVER,
    saved && {
      method: 'POST',
      // متن ساده، تا مرورگر پیش از آن درخواست OPTIONS نفرستد؛ Apps Script به آن جواب نمی‌دهد.
      headers: { 'Content-Type': 'text/plain' },
      body: JSON.stringify({
        id: saved.id,
        days: days.map(([day, [pages, ayahs]]) => [Number(day), Math.round(pages * 100) / 100, ayahs]),
        stats,
      }),
      // با بسته شدن برنامه هم فرستاده شود.
      keepalive: !stats,
      // اینترنت نیمه‌قطع نباید کاربر را بی‌پایان منتظر بگذارد.
      signal: stats ? AbortSignal.timeout?.(25_000) : undefined,
    },
  )
  const answer = await response.json()
  if (answer.error) throw new Error(answer.error)
  if (days.length)
    update((now) => {
      for (const [day, [, ayahs]] of days) now.sent[day] = ayahs
    })
  return answer
}

const LAST = 'last-stats'

/** آماری که امروز آخرین بار آمده؛ جواب سرور چند ثانیه طول می‌کشد و تا برسد همین دیده می‌شود. */
export function lastStats(): Answer | undefined {
  try {
    const answer: Answer | null = JSON.parse(localStorage.getItem(LAST) ?? 'null')
    // در آمار دیروز، «امروز» و «این هفته» دیگر درست نیست.
    if (answer?.stats.top && answer.stats.chart.at(-1)?.[0] === dayBefore(0)) return answer
  } catch {
    // دادهٔ خراب یا حالت خصوصی مرورگر
  }
}

let loadedAt = 0
/** کمتر از یک دقیقه پیش آمده و بعدش چیزی خوانده نشده است؛ انتظار دوباره لازم نیست. */
export const isFresh = () => Date.now() - loadedAt < 60_000 && !unsent(read()).length && !!lastStats()

let running: { days: string; answer: Promise<Answer> } | undefined
/** اگر همین درخواست در راه است (مثلاً از لحظهٔ باز شدن برنامه)، منتظر همان می‌ماند. */
export function loadStats() {
  const days = JSON.stringify(unsent(read()))
  if (running?.days === days) return running.answer
  const answer = send(true).then((fresh) => {
    loadedAt = Date.now()
    try {
      localStorage.setItem(LAST, JSON.stringify(fresh))
    } catch {
      // دفعهٔ بعد فقط کمی دیرتر می‌آید
    }
    return fresh
  })
  const mine = (running = { days, answer })
  const done = () => {
    if (running === mine) running = undefined
  }
  answer.then(done, done)
  return answer
}

/** هنگام باز شدن برنامه: مراجعهٔ امروز ثبت می‌شود و خواندن‌ها موقع بیرون رفتن فرستاده می‌شوند. */
export function startStats() {
  if (!hasStats) return
  // موقع باز شدن، آمار هم گرفته و نگه داشته می‌شود تا صفحهٔ رتبه‌ها از همان اول پر باشد.
  const sync = (stats = false) => {
    if (navigator.onLine && unsent(read()).length) (stats ? loadStats() : send(false)).catch(() => {})
  }
  const visit = () => {
    // مرورگر داخل تلگرام و ایتا معمولاً همان لحظه جایش را به مرورگر اصلی می‌دهد؛ یک نفر دو بار شمرده نشود.
    if (!inApp)
      update((saved) => {
        saved.days[dayBefore(0)] ??= [0, 0]
        for (const day of Object.keys(saved.days))
          if (Number(day) < dayBefore(KEEP_DAYS)) {
            delete saved.days[day]
            delete saved.sent[day]
          }
      })
    sync(true)
  }
  visit()
  addEventListener('online', () => sync())
  // برنامهٔ نصب‌شده روزها در پس‌زمینه باز می‌ماند؛ برگشتن به آن در روز تازه هم یک مراجعه است.
  document.addEventListener('visibilitychange', () => (document.hidden ? sync() : visit()))
}
