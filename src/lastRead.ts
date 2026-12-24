import { surahs } from './quran'

const KEY = 'last-read'

export interface Place {
  surah: number
  ayah: number
}

/** آخرین آیه‌ای که کاربر خوانده؛ اگر هنوز چیزی نخوانده باشد null. */
export function lastRead(): Place | null {
  try {
    const [surah, ayah] = (localStorage.getItem(KEY) ?? '').split(':').map(Number)
    const count = surahs.find((s) => s.id === surah)?.ayahs ?? 0
    return ayah >= 1 && ayah <= count ? { surah, ayah } : null
  } catch {
    return null
  }
}

export function rememberPlace({ surah, ayah }: Place) {
  try {
    localStorage.setItem(KEY, `${surah}:${ayah}`)
  } catch {
    // حالت خصوصی مرورگر: دفعهٔ بعد جای قبلی پیشنهاد نمی‌شود
  }
}
