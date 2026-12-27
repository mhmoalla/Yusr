import { surahs } from './quran'

const KEY = 'last-read'
const MAX = 3

export interface Place {
  surah: number
  ayah: number
}

const same = (a: Place, b: Place) => a.surah === b.surah && a.ayah === b.ayah

/** سه جای آخری که کاربر خوانده، تازه‌ترین اول. ذخیره‌شده به شکل «۲:۲۵۵,۱۸:۱۰» است. */
export function lastPlaces(): Place[] {
  try {
    return (localStorage.getItem(KEY) ?? '')
      .split(',')
      .map((text) => {
        const [surah, ayah] = text.split(':').map(Number)
        return { surah, ayah }
      })
      .filter(({ surah, ayah }) => ayah >= 1 && ayah <= (surahs.find((s) => s.id === surah)?.ayahs ?? 0))
      .slice(0, MAX)
  } catch {
    return []
  }
}

/**
 * با هر ورق زدن از from به to. اگر from خودش ثبت شده بود، همان خواندن ادامه دارد و جایش عوض می‌شود؛
 * وگرنه خواندن از جای تازه‌ای شروع شده و جاهای قبلی سر جایشان می‌مانند.
 */
export function rememberPlace(from: Place, to: Place) {
  try {
    const rest = lastPlaces().filter((p) => !same(p, from) && !same(p, to))
    localStorage.setItem(KEY, [to, ...rest].slice(0, MAX).map((p) => `${p.surah}:${p.ayah}`).join(','))
  } catch {
    // حالت خصوصی مرورگر: دفعهٔ بعد جای قبلی پیشنهاد نمی‌شود
  }
}
