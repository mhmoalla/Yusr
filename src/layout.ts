import { QURAN_FONT, type Ayah } from './quran'

/** یک صفحهٔ سوایپ: یک آیهٔ کامل، یا بخشی از آیه‌ای که در یک صفحه جا نمی‌شود. */
export interface Page {
  ayah: number
  part: number
  parts: number
  /** شمارهٔ کلمه‌ها در آیه، خط به خط */
  lines: number[][]
  first: number
  last: number
}

export interface Metrics {
  width: number
  height: number
  fontSize: number
  lineHeight: number
  gap: number
}

const clamp = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v))

export function metricsFor(width: number, height: number): Metrics {
  // اگر کاربر قلم مرورگر را بزرگ کرده باشد، آیه هم به همان نسبت بزرگ می‌شود.
  const scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1
  const fontSize = Math.round(clamp(34, Math.min(width, height) * 0.1, 54) * scale)
  return { width, height, fontSize, lineHeight: Math.round(fontSize * 2), gap: fontSize * 0.26 }
}

/** بیشترین تعداد خط در هر صفحه؛ بقیهٔ آیه با «…» به صفحهٔ بعد می‌رود. */
const MAX_LINES = 5

// نشانه‌های وقفی که ایستادن روی آن‌ها جایز است: صلی، قلی، م، ج
const WAQF = /[\u06D6\u06D7\u06D8\u06DA]/

export function paginate(ayahs: Ayah[], m: Metrics): Page[] {
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = `${m.fontSize}px "${QURAN_FONT}"`
  ctx.direction = 'rtl'
  const cache = new Map<string, number>()
  const measure = (text: string) => {
    let w = cache.get(text)
    if (w === undefined) cache.set(text, (w = ctx.measureText(text).width + m.gap))
    return w
  }

  const maxWidth = Math.min(m.width - 32, 760)
  // بالای آیه همیشه جای ترجمهٔ کلمه می‌ماند؛ پایین هم همان اندازه تا آیه وسط بماند.
  const reserve = clamp(84, m.height * 0.18, 170)
  const maxLines = Math.max(1, Math.min(MAX_LINES, Math.floor((m.height - 2 * reserve) / m.lineHeight)))
  const moreWidth = m.fontSize // جای «…» آخر صفحه‌ای که آیه‌اش ادامه دارد و اول صفحهٔ بعدش

  return ayahs.flatMap((ayah) => {
    const count = ayah.words.length
    const widths = ayah.words.map((w) => measure(w[0]))
    // نشان پایان آیه از کلمهٔ آخر جدا نمی‌شود.
    widths[count - 1] += measure(ayah.end)

    const breakLines = (from: number, to: number, limit: number) => {
      const lines: number[][] = []
      let room = -1
      for (let i = from; i < to; i++) {
        const w = widths[i] + (i === to - 1 && to < count ? moreWidth : 0) + (i === from && from > 0 ? moreWidth : 0)
        if (!lines.length || w > room) {
          lines.push([])
          room = limit
        }
        lines[lines.length - 1].push(i)
        room -= w
      }
      return lines
    }

    // کم‌عرض‌ترین حالتی که تعداد خط را زیاد نکند، تا خط‌ها هم‌اندازه شوند.
    const balanced = (from: number, to: number) => {
      const target = breakLines(from, to, maxWidth).length
      let lo = 0
      let hi = maxWidth
      while (hi - lo > 4) {
        const mid = (lo + hi) / 2
        if (breakLines(from, to, mid).length <= target) hi = mid
        else lo = mid
      }
      return breakLines(from, to, hi)
    }

    const ranges: [number, number][] = []
    for (let from = 0; from < count; ) {
      const lines = breakLines(from, count, maxWidth)
      if (lines.length <= maxLines) {
        ranges.push([from, count])
        break
      }
      const limit = lines[maxLines][0]
      const ideal = (count - from) / Math.ceil(lines.length / maxLines)
      let best = from + 1
      let bestScore = Infinity
      for (let end = from + 1; end <= limit; end++) {
        if (ayah.words[end]?.[2]) continue // ترکیب بین دو صفحه نصف نمی‌شود
        // «…» هم باید در خط آخر جا شود.
        if (end > from + 1 && breakLines(from, end, maxWidth).length > maxLines) break
        // عبارتی که توضیح دارد هم تا بشود در یک صفحه می‌ماند.
        const cutsNote = ayah.notes?.some((n) => end > n.from && end <= n.to)
        const score = Math.abs(end - from - ideal) + (WAQF.test(ayah.words[end - 1][0]) ? 0 : 7) + (cutsNote ? 7 : 0)
        if (score < bestScore) [best, bestScore] = [end, score]
      }
      ranges.push([from, best])
      from = best
    }

    return ranges.map(([from, to], part) => ({
      ayah: ayah.n,
      part,
      parts: ranges.length,
      lines: balanced(from, to),
      first: from,
      last: to - 1,
    }))
  })
}
