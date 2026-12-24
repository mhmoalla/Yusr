import hafsUrl from 'kfgqpc-uthmanic-script-hafs-regular/arabic.otf?url'
import surahList from './data/surahs.json'

/** joined یعنی این کلمه با کلمهٔ قبل یک ترکیب است و معنی‌شان یکی است: «أم الكتاب». */
export type Word = [arabic: string, persian: string, joined?: 1]
/** توضیح کوتاه یک عبارت، برای جایی که ترجمه به‌تنهایی کافی نیست؛ از کلمهٔ from تا to. */
export interface Note {
  from: number
  to: number
  text: string
  /** شأن نزول: ماجرایی که آیه دربارهٔ آن نازل شده */
  nozul?: string
}
export interface Ayah {
  n: number
  end: string
  words: Word[]
  notes?: Note[]
}

export const surahs = surahList
export const QURAN_FONT = 'Uthman Taha Hafs'

export const fa = (n: number) => n.toLocaleString('fa-IR')

/** قلم عثمان طاها را بار می‌کند؛ اندازه‌گیری کلمه‌ها فقط بعد از این درست است. */
let font: Promise<unknown> | undefined
export function loadQuranFont() {
  font ??= new FontFace(QURAN_FONT, `url(${hafsUrl})`)
    .load()
    .then((face) => document.fonts.add(face))
    .catch((e) => {
      font = undefined
      throw e
    })
  return font
}

// هر سوره پروندهٔ جداست و فقط وقتی باز شود دانلود می‌شود.
const files = import.meta.glob<Ayah[]>('./data/surah-*.json', { import: 'default' })
// فعلاً فقط بعضی سوره‌ها توضیح دارند.
const notes = import.meta.glob<[n: number, from: number, to: number, text: string, nozul?: string][]>('./data/explain-*.json', {
  import: 'default',
})

export async function loadSurah(surah: number): Promise<Ayah[]> {
  const [ayahs, list] = await Promise.all([
    files[`./data/surah-${surah}.json`](),
    notes[`./data/explain-${surah}.json`]?.(),
    loadQuranFont(),
  ])
  if (!list) return ayahs
  return ayahs.map((ayah) => ({
    ...ayah,
    notes: list.filter((n) => n[0] === ayah.n).map(([, from, to, text, nozul]) => ({ from, to, text, nozul })),
  }))
}
