import { QURAN_FONT, type Ayah, type Part } from './quran'
import { textScale } from './textSize'

/** کلمهٔ i از آیهٔ n */
export interface Token {
  n: number
  i: number
}

/** یک صفحه: چند آیهٔ کوتاه پشت سر هم، یک آیهٔ کامل، یا بخشی از آیه‌ای که در یک صفحه جا نمی‌شود. */
export interface Page {
  surah: number
  /** اولین و آخرین آیهٔ صفحه */
  ayah: number
  to: number
  part: number
  parts: number
  /** کلمه‌ها، خط به خط */
  lines: Token[][]
  /** اولین کلمهٔ صفحه در آیهٔ اول و آخرین کلمه‌اش در آیهٔ آخر */
  first: number
  last: number
}

export interface Metrics {
  width: number
  height: number
  fontSize: number
  lineHeight: number
  gap: number
  /** بلندی سطر «بسم الله» بالای آیهٔ اول */
  basmala: number
}

const clamp = (min: number, v: number, max: number) => Math.min(max, Math.max(min, v))

export function metricsFor(width: number, height: number): Metrics {
  // اگر کاربر نوشته را بزرگ کرده باشد، آیه هم به همان نسبت بزرگ می‌شود.
  const scale = textScale()
  const fontSize = Math.round(clamp(34, Math.min(width, height) * 0.1, 54) * scale)
  return { width, height, fontSize, lineHeight: Math.round(fontSize * 2), gap: fontSize * 0.26, basmala: Math.round(fontSize * 1.6) }
}

/** در حمد خودش آیهٔ اول است و توبه «بسم الله» ندارد. */
const startsWithBasmala = (surah: number) => surah !== 1 && surah !== 9
/** بالای این صفحه «بسم الله» می‌آید؟ */
export const hasBasmala = (page: Page) => page.ayah === 1 && page.part === 0 && startsWithBasmala(page.surah)

/** بیشترین تعداد خط در هر صفحه؛ بقیهٔ آیه با «…» به صفحهٔ بعد می‌رود. */
const MAX_LINES = 5
/** آیه‌های کوتاه تا این تعداد خط کنار هم در یک صفحه می‌آیند. */
const GROUP_LINES = 3
/** اگر بخش‌های سوره بار نشده باشند، آیه‌ها ده‌تا ده‌تا چیده می‌شوند. */
const BLOCK = 10

// نشانه‌های وقفی که ایستادن روی آن‌ها جایز است: صلی، قلی، م، ج
const WAQF = /[\u06D6\u06D7\u06D8\u06DA]/

/** شکستن کلمه‌های from تا to (خود to نه) در خط‌هایی به عرض limit */
function breakLines(from: number, to: number, limit: number, width: (i: number) => number) {
  const lines: number[][] = []
  let room = -1
  for (let i = from; i < to; i++) {
    const w = width(i)
    if (!lines.length || w > room) {
      lines.push([])
      room = limit
    }
    lines[lines.length - 1].push(i)
    room -= w
  }
  return lines
}

/**
 * صفحه‌های هر بخش سوره فقط وقتی لازم شود حساب می‌شود، نه همهٔ سوره با هم؛
 * وگرنه باز شدن سورهٔ بلندی مثل بقره روی گوشی مکث می‌کند.
 */
export function paginate(surah: number, ayahs: Ayah[], parts: Part[] | undefined, m: Metrics) {
  const ctx = document.createElement('canvas').getContext('2d')!
  ctx.font = `${m.fontSize}px "${QURAN_FONT}"`
  ctx.direction = 'rtl'
  const cache = new Map<string, number>()
  const measure = (text: string) => {
    let w = cache.get(text)
    if (w === undefined) cache.set(text, (w = ctx.measureText(text).width + m.gap))
    return w
  }
  /** عرض کلمه‌های آیه؛ نشان پایان آیه از کلمهٔ آخر جدا نمی‌شود. */
  const widthsOf = (ayah: Ayah) => {
    const widths = ayah.words.map((w) => measure(w[0]))
    widths[widths.length - 1] += measure(ayah.end)
    return widths
  }

  const maxWidth = Math.min(m.width - 32, 760)
  // بالای آیه همیشه جای ترجمهٔ کلمه می‌ماند؛ پایین هم همان اندازه تا آیه وسط بماند.
  // با نوشتهٔ بزرگ، ترجمه و عنوان بخش هم جای بیشتری می‌خواهند.
  const reserve = clamp(84, m.height * 0.18, 170) * textScale()
  /** بیشترین تعداد خط صفحه‌ای که با آیهٔ n شروع می‌شود؛ در صفحهٔ کوچک، «بسم الله» جای یک خط را می‌گیرد. */
  const maxLinesAt = (n: number) => {
    const head = n === 1 && startsWithBasmala(surah) ? m.basmala : 0
    return Math.max(1, Math.min(MAX_LINES, Math.floor((m.height - 2 * reserve - head) / m.lineHeight)))
  }
  const moreWidth = m.fontSize // جای «…» آخر صفحه‌ای که آیه‌اش ادامه دارد و اول صفحهٔ بعدش

  // کم‌عرض‌ترین حالتی که تعداد خط را زیاد نکند، تا خط‌ها هم‌اندازه شوند.
  const balanced = (from: number, to: number, width: (i: number) => number) => {
    const target = breakLines(from, to, maxWidth, width).length
    let lo = 0
    let hi = maxWidth
    while (hi - lo > 4) {
      const mid = (lo + hi) / 2
      if (breakLines(from, to, mid, width).length <= target) hi = mid
      else lo = mid
    }
    return breakLines(from, to, hi, width)
  }

  /** صفحه‌های یک آیه به‌تنهایی */
  const split = (ayah: Ayah, widths: number[]): Page[] => {
    const count = widths.length
    const maxLines = maxLinesAt(ayah.n)
    const widthIn = (from: number, to: number) => (i: number) =>
      widths[i] + (i === to - 1 && to < count ? moreWidth : 0) + (i === from && from > 0 ? moreWidth : 0)
    const linesOf = (from: number, to: number) => breakLines(from, to, maxWidth, widthIn(from, to))

    const ranges: [number, number][] = []
    for (let from = 0; from < count; ) {
      const lines = linesOf(from, count)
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
        if (end > from + 1 && linesOf(from, end).length > maxLines) break
        // عبارتی که توضیح دارد هم تا بشود در یک صفحه می‌ماند.
        const cutsNote = ayah.notes?.some((n) => end > n.from && end <= n.to)
        const score = Math.abs(end - from - ideal) + (WAQF.test(ayah.words[end - 1][0]) ? 0 : 7) + (cutsNote ? 7 : 0)
        if (score < bestScore) [best, bestScore] = [end, score]
      }
      ranges.push([from, best])
      from = best
    }

    return ranges.map(([from, to], part) => ({
      surah,
      ayah: ayah.n,
      to: ayah.n,
      part,
      parts: ranges.length,
      lines: balanced(from, to, widthIn(from, to)).map((line) => line.map((i) => ({ n: ayah.n, i }))),
      first: from,
      last: to - 1,
    }))
  }

  /**
   * صفحه‌های آیه‌های from تا to: آیه‌های کوتاه کنار هم، با کمترین تعداد صفحه؛
   * و میان چیدمان‌های هم‌تعداد، آن که صفحه‌هایش هم‌اندازه‌ترند، تا آیهٔ دوکلمه‌ای تنها نماند.
   */
  const layBlock = (from: number, to: number): Page[] => {
    const list = ayahs.slice(from - 1, to)
    const widths = list.map(widthsOf)
    const alone = list.map((ayah, k) => split(ayah, widths[k]))
    /** cost[k]: هزینهٔ چیدن آیهٔ k تا آخر؛ next[k]: اولین آیهٔ صفحهٔ بعد */
    const cost: number[] = Array(list.length + 1).fill(0)
    const next: number[] = []
    for (let k = list.length - 1; k >= 0; k--) {
      cost[k] = Infinity
      const row: number[] = []
      let sum = 0
      for (let j = k; j < list.length; j++) {
        if (j > k && (alone[k].length > 1 || alone[j].length > 1)) break
        for (const w of widths[j]) {
          row.push(w)
          sum += w / maxWidth
        }
        if (j > k && breakLines(0, row.length, maxWidth, (i) => row[i]).length > Math.min(GROUP_LINES, maxLinesAt(list[k].n))) break
        const c = 1000 + sum * sum + cost[j + 1]
        if (c < cost[k]) [cost[k], next[k]] = [c, j + 1]
      }
    }

    const pages: Page[] = []
    for (let k = 0; k < list.length; k = next[k]) {
      const end = next[k]
      if (end === k + 1) {
        pages.push(...alone[k])
        continue
      }
      const group = list.slice(k, end)
      const tokens = group.flatMap((ayah) => ayah.words.map((_, i) => ({ n: ayah.n, i })))
      const row = widths.slice(k, end).flat()
      pages.push({
        surah,
        ayah: group[0].n,
        to: group[group.length - 1].n,
        part: 0,
        parts: 1,
        lines: balanced(0, row.length, (i) => row[i]).map((line) => line.map((i) => tokens[i])),
        first: 0,
        last: tokens[tokens.length - 1].i,
      })
    }
    return pages
  }

  // دو بخش سوره در یک صفحه نمی‌آیند؛ عنوان بالای صفحه و «جای آیه در سوره» همیشه مال همهٔ صفحه است.
  const blocks: { from: number; to: number }[] =
    parts ??
    Array.from({ length: Math.ceil(ayahs.length / BLOCK) }, (_, b) => ({
      from: b * BLOCK + 1,
      to: Math.min(ayahs.length, (b + 1) * BLOCK),
    }))
  const blockOf = (ayah: number) => blocks.findIndex((b) => ayah >= b.from && ayah <= b.to)
  const ready: Page[][] = []
  /** صفحه‌های بخش b، یا undefined اگر سوره چنین بخشی ندارد */
  const pagesOf = (b: number): Page[] | undefined =>
    blocks[b] && (ready[b] ??= layBlock(blocks[b].from, blocks[b].to))

  return {
    /** صفحه‌ای که این کلمهٔ آیه در آن است */
    at: (ayah: number, word: number) =>
      pagesOf(blockOf(ayah))!.find(
        (p) => ayah >= p.ayah && ayah <= p.to && (p.parts === 1 || (word >= p.first && word <= p.last)),
      )!,
    /** صفحه‌ای که delta صفحه بعد (یا قبل) از page است؛ undefined یعنی سوره تمام شده */
    near(page: Page, delta: number): Page | undefined {
      let b = blockOf(page.ayah)
      let list = pagesOf(b)
      let i = list!.indexOf(page) + delta
      while (list && i < 0) {
        list = pagesOf(--b)
        i += list?.length ?? 0
      }
      while (list && i >= list.length) {
        i -= list.length
        list = pagesOf(++b)
      }
      return list?.[i]
    },
  }
}
