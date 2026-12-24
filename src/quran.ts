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
/** یک بخش از سوره: چند آیهٔ پشت سر هم که یک حرف می‌زنند. سیاق آیه‌ها از همین‌ها معلوم می‌شود. */
export interface Part {
  from: number
  to: number
  title: string
  text: string
}
/** صفحهٔ «دربارهٔ سوره»: کلیات، بخش‌ها و چند پرسش و پاسخ */
export interface About {
  intro: string
  parts: Part[]
  qa: [question: string, answer: string][]
}
export interface Surah {
  ayahs: Ayah[]
  parts?: Part[]
}

export const surahs = surahList
export const QURAN_FONT = 'Uthman Taha Hafs'

export const fa = (n: number) => n.toLocaleString('fa-IR')

/** «آیهٔ ۱»، «آیه‌های ۲ و ۳»، «آیه‌های ۴ تا ۹» */
export const rangeLabel = ({ from, to }: { from: number; to: number }) =>
  from === to ? `آیهٔ ${fa(from)}` : `آیه‌های ${fa(from)} ${to === from + 1 ? 'و' : 'تا'} ${fa(to)}`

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
// فعلاً فقط بعضی سوره‌ها صفحهٔ «دربارهٔ سوره» دارند.
const abouts = import.meta.glob<{
  intro: string
  parts: [from: number, to: number, title: string, text: string][]
  qa: [question: string, answer: string][]
}>('./data/about-*.json', { import: 'default' })

export const hasAbout = (surah: number) => `./data/about-${surah}.json` in abouts

export async function loadAbout(surah: number): Promise<About | undefined> {
  const raw = await abouts[`./data/about-${surah}.json`]?.()
  return raw && { ...raw, parts: raw.parts.map(([from, to, title, text]) => ({ from, to, title, text })) }
}

export async function loadSurah(surah: number): Promise<Surah> {
  const [ayahs, list, about] = await Promise.all([
    files[`./data/surah-${surah}.json`](),
    notes[`./data/explain-${surah}.json`]?.(),
    loadAbout(surah),
    loadQuranFont(),
  ])
  return {
    parts: about?.parts,
    ayahs: list
      ? ayahs.map((ayah) => ({
          ...ayah,
          notes: list.filter((n) => n[0] === ayah.n).map(([, from, to, text, nozul]) => ({ from, to, text, nozul })),
        }))
      : ayahs,
  }
}
