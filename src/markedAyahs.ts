import type { Place } from './lastRead'
import { surahs } from './quran'

const KEY = 'marks'
const NOTES = 'mark-notes'

export const samePlace = (a: Place, b: Place) => a.surah === b.surah && a.ayah === b.ayah

/** آیه‌هایی که خواننده نشان کرده، تازه‌ترین اول. ذخیره‌شده به شکل «2:255,18:10» است. */
export function readMarks(): Place[] {
  try {
    return (localStorage.getItem(KEY) ?? '')
      .split(',')
      .map((text) => {
        const [surah, ayah] = text.split(':').map(Number)
        return { surah, ayah }
      })
      .filter(({ surah, ayah }) => ayah >= 1 && ayah <= (surahs[surah - 1]?.ayahs ?? 0))
  } catch {
    return []
  }
}

export function saveMarks(marks: Place[]) {
  try {
    localStorage.setItem(KEY, marks.map((m) => `${m.surah}:${m.ayah}`).join(','))
  } catch {
    // حالت خصوصی مرورگر: نشان‌ها فقط تا بسته‌شدن صفحه می‌مانند
  }
}

/** یادداشت خواننده برای آیه‌های نشان‌شده؛ کلیدش «2:255» است. */
export type MarkNotes = Record<string, string>
export const placeKey = ({ surah, ayah }: Place) => `${surah}:${ayah}`

export function readMarkNotes(): MarkNotes {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(NOTES) ?? '{}')
    return saved && typeof saved === 'object' ? (saved as MarkNotes) : {}
  } catch {
    return {}
  }
}

/** با برداشتن نشان، یادداشت پاک نمی‌شود تا اگر اشتباهی بود یا آیه دوباره نشان شد، برگردد. */
export function saveMarkNotes(notes: MarkNotes) {
  try {
    localStorage.setItem(NOTES, JSON.stringify(notes))
  } catch {
    // حالت خصوصی مرورگر: یادداشت فقط تا بسته‌شدن این صفحه می‌ماند
  }
}

/** نشان این آیه را می‌گذارد یا برمی‌دارد و فهرست تازه را برمی‌گرداند. */
export function toggleMark(place: Place): Place[] {
  const marks = readMarks()
  const rest = marks.filter((m) => !samePlace(m, place))
  const now = rest.length < marks.length ? rest : [place, ...marks]
  saveMarks(now)
  return now
}
