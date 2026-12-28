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
/** بیشتر از این، سرور هم نمی‌پذیرد. */
const KEEP_DAYS = 14

interface Saved {
  id: string
  /** جمع هر روز: صفحه و آیه */
  days: Record<string, [pages: number, ayahs: number]>
  /** تعداد آیه‌ای که از هر روز به سرور رسیده است */
  sent: Record<string, number>
  /** آیه‌هایی که امروز شمرده شده‌اند؛ رفت‌وبرگشت روی یک صفحه دو بار حساب نمی‌شود. */
  today: { day: number; ayahs: string[] }
}

/** [رتبه، شمارهٔ خواننده، صفحه] */
export type Row = [rank: number, reader: number, pages: number]
export interface Place {
  rank: number
  of: number
  pages: number
  /** چند صفحه تا نفر بالاتر مانده است */
  gap: number
}
export interface Stats {
  readers: number
  pages: number
  weekReaders: number
  /** ۱۴ روز آخر: روز و تعداد نفر */
  chart: [day: number, readers: number][]
  /** نفر اول هفتهٔ پیش */
  champion: [reader: number, pages: number] | null
  week: Row[]
  all: Row[]
}
export interface Answer {
  stats: Stats
  me?: { n: number; week: Place | null; all: Place | null } | null
}

const dayNumber = (time: number) => Number(new Date(time).toISOString().slice(0, 10).replaceAll('-', ''))
/** روز به وقت تهران، مثل 20261228 */
const dayBefore = (days: number) => dayNumber(Date.now() + 3.5 * 3_600_000 - days * 86_400_000)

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
    }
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
    },
  )
  const answer = await response.json()
  if (answer.error) throw new Error(answer.error)
  if (days.length)
    update((now) => {
      for (const [day, [, ayahs]] of days) now.sent[day] = ayahs
      for (const day of Object.keys(now.days))
        if (Number(day) < dayBefore(0) && now.sent[day] === now.days[day][1]) {
          delete now.days[day]
          delete now.sent[day]
        }
    })
  return answer
}

const LAST = 'last-stats'

/** آماری که امروز آخرین بار آمده؛ جواب سرور چند ثانیه طول می‌کشد و تا برسد همین دیده می‌شود. */
export function lastStats(): Answer | undefined {
  try {
    const answer: Answer | null = JSON.parse(localStorage.getItem(LAST) ?? 'null')
    // در آمار دیروز، «امروز» و «این هفته» دیگر درست نیست.
    if (answer?.stats.chart.at(-1)?.[0] === dayBefore(0)) return answer
  } catch {
    // دادهٔ خراب یا حالت خصوصی مرورگر
  }
}

export async function loadStats() {
  const answer = await send(true)
  try {
    localStorage.setItem(LAST, JSON.stringify(answer))
  } catch {
    // دفعهٔ بعد فقط کمی دیرتر می‌آید
  }
  return answer
}

/** هنگام باز شدن برنامه: مراجعهٔ امروز ثبت می‌شود و خواندن‌ها موقع بیرون رفتن فرستاده می‌شوند. */
export function startStats() {
  if (!hasStats) return
  const sync = () => {
    if (navigator.onLine && unsent(read()).length) send(false).catch(() => {})
  }
  const visit = () => {
    // مرورگر داخل تلگرام و ایتا معمولاً همان لحظه جایش را به مرورگر اصلی می‌دهد؛ یک نفر دو بار شمرده نشود.
    if (!inApp)
      update((saved) => {
        saved.days[dayBefore(0)] ??= [0, 0]
        for (const day of Object.keys(saved.days)) if (Number(day) < dayBefore(KEEP_DAYS)) delete saved.days[day]
      })
    sync()
  }
  visit()
  addEventListener('online', sync)
  // برنامهٔ نصب‌شده روزها در پس‌زمینه باز می‌ماند؛ برگشتن به آن در روز تازه هم یک مراجعه است.
  document.addEventListener('visibilitychange', () => (document.hidden ? sync() : visit()))
}
