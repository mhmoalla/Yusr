import hafsUrl from 'kfgqpc-uthmanic-script-hafs-regular/arabic.otf?url'
import pages from './data/pages.json'
import surahList from './data/surahs.json'

/** joined یعنی این کلمه با کلمهٔ قبل یک ترکیب است و معنی‌شان یکی است: «أم الكتاب». */
export type Word = [arabic: string, persian: string, joined?: 1]
export interface RelatedVerse {
  surah: number
  ayah: number
  arabic: string
  meaning: string
}
/** توضیح کوتاه یک عبارت، برای جایی که ترجمه به‌تنهایی کافی نیست؛ از کلمهٔ from تا to. */
export interface Note {
  from: number
  to: number
  text: string
  source: string
  related?: RelatedVerse
  /** شأن نزول: ماجرایی که آیه دربارهٔ آن نازل شده */
  nozul?: string
  /** نمودارهای موضوعی که این عبارت در آن‌هاست؛ عبارتی که فقط نمودار دارد متنش خالی است. */
  charts?: ChartMark[]
}
/** جای یک عبارت در نمودار: path شمارهٔ بخش است و branch برچسب خود آیه */
export interface ChartMark {
  id: string
  title: string
  path: string
  branch: string
}
/**
 * یک آیه در نمودار؛ from اولین کلمهٔ عبارت است، label برچسبش، مثل «خشم»، و action کاری که
 * در آن موقعیت می‌شود، مثل «خویشتن‌داری».
 */
export type ChartAyah = [surah: number, ayah: number, from: number, text: string, label: string, action?: string]
/** نمودار یک موضوع: بخش‌ها و آیه‌هایشان (scripts/charts.json)؛ همهٔ نمودارها همین یک ساختار را دارند. */
export interface Chart {
  title: string
  branches: { title: string; ayahs: ChartAyah[] }[]
}
/** ریشه، ساختار یا نکتهٔ نحوی یک کلمه؛ از کلمهٔ from تا to. */
export interface WordNote {
  from: number
  to: number
  /** خالی یعنی فقط نکته دارد */
  root: string
  text: string
}
export interface Ayah {
  n: number
  end: string
  words: Word[]
  meaning?: string
  notes?: Note[]
  grammar?: WordNote[]
}
/** یک بخش از سوره: چند آیهٔ پشت سر هم که یک حرف می‌زنند. سیاق آیه‌ها از همین‌ها معلوم می‌شود. */
export interface Part {
  from: number
  to: number
  title: string
  text: string
}
/** صفحهٔ «دربارهٔ سوره»: مشخصات، کلیات، بخش‌ها و چند پرسش و پاسخ */
export interface About {
  place: 'مکه' | 'مدینه'
  /** وقتی محل نزول قطعی نیست: «به نظر بیشتر مفسران» */
  placeNote?: string
  topic: string
  /** نام دیگر سوره، اگر دارد */
  names?: string
  intro: string
  /** فقط در سورهٔ بلند: چند بخش زیر یک عنوان */
  sections?: { from: number; to: number; title: string }[]
  parts: Part[]
  qa: [question: string, answer: string][]
}
export interface Surah {
  ayahs: Ayah[]
  about?: About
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
const meanings = import.meta.glob<string[]>('./meanings/*.json', { import: 'default' })
type RawNote = [n: number, from: number, to: number, text: string, nozul: string, source: string, related?: RelatedVerse]
const notes = import.meta.glob<RawNote[]>('./data/explain-*.json', {
  import: 'default',
})
/** at: [آیه، از کلمهٔ، تا کلمهٔ، شمارهٔ متن در notes] */
type RawWordNotes = { notes: [root: string, text: string][]; at: [n: number, from: number, to: number, note: number][] }
const grammars = import.meta.glob<RawWordNotes>('./data/words-*.json', { import: 'default' })
const charts = import.meta.glob<Chart>('./data/chart-*.json', { import: 'default' })
type RawMark = [n: number, from: number, to: number, id: string, title: string, path: string, branch: string]
/** عبارت‌های نمودارها، به ترتیب سوره؛ کوچک است و همه‌اش یک پرونده است. */
const chartMarks = () => import('./data/charts.json').then((file) => file.default as unknown as Record<number, RawMark[] | undefined>)
// فعلاً فقط بعضی سوره‌ها صفحهٔ «دربارهٔ سوره» دارند.
const abouts = import.meta.glob<
  Omit<About, 'parts' | 'sections'> & {
    sections?: [from: number, to: number, title: string][]
    parts: [from: number, to: number, title: string, text: string][]
  }
>('./data/about-*.json', { import: 'default' })

/** اولین آیهٔ هر جزء، به شکل [سوره، آیه] */
export const JUZ_START = [
  [1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41],
  [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56],
  [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1],
]
/** چندمین جزء یا صفحه: تعداد آن‌هایی که تا این آیه شروع شده‌اند */
const countUntil = (starts: number[][], surah: number, ayah: number) =>
  starts.filter(([s, a]) => s < surah || (s === surah && a <= ayah)).length
/** جزئی که این آیه در آن است */
const juzAt = (surah: number, ayah: number) => countUntil(JUZ_START, surah, ayah)

/** صفحه‌ای از مصحف ۶۰۴ صفحه‌ای مدینه که این آیه در آن است */
export const mushafPage = (surah: number, ayah: number) => countUntil(pages, surah, ayah)

/** چندمین آیهٔ کل قرآن */
const ayahsBefore: number[] = []
surahs.reduce((sum, s) => (ayahsBefore.push(sum), sum + s.ayahs), 0)
const nthAyah = ([surah, ayah]: number[]) => ayahsBefore[surah - 1] + ayah

/** سهم این آیه از صفحهٔ مصحف: در صفحه‌ای با ۵ آیه، یک‌پنجم. جمع آیه‌های هر صفحه یک می‌شود. */
export function pageShare(surah: number, ayah: number) {
  const page = mushafPage(surah, ayah)
  const end = pages[page] ? nthAyah(pages[page]) : nthAyah([114, surahs[113].ayahs]) + 1
  return 1 / (end - nthAyah(pages[page - 1]))
}

/** «صفحهٔ ۴۲»، «صفحهٔ ۵۹۹ و ۶۰۰»: جای این آیه‌ها در مصحف */
export function mushafPageLabel(surah: number, from: number, to: number) {
  const first = mushafPage(surah, from)
  const last = mushafPage(surah, to)
  return `صفحهٔ ${fa(first)}${last > first ? ` و ${fa(last)}` : ''}`
}

/** «۳۰»، «۱ تا ۳»: جزء یا جزءهایی که سوره در آن‌هاست */
export function juzLabel(surah: number) {
  const first = juzAt(surah, 1)
  const last = juzAt(surah, surahs[surah - 1].ayahs)
  return first === last ? fa(first) : `${fa(first)} ${last === first + 1 ? 'و' : 'تا'} ${fa(last)}`
}

export const hasAbout = (surah: number) => `./data/about-${surah}.json` in abouts

export async function loadAbout(surah: number): Promise<About | undefined> {
  const raw = await abouts[`./data/about-${surah}.json`]?.()
  return (
    raw && {
      ...raw,
      sections: raw.sections?.map(([from, to, title]) => ({ from, to, title })),
      parts: raw.parts.map(([from, to, title, text]) => ({ from, to, title, text })),
    }
  )
}

export const loadChart = (id: string) => charts[`./data/chart-${id}.json`]()

/** عبارت‌های نمودار را به توضیح همان عبارت می‌چسباند؛ اگر توضیحی نبود، یکی با متن خالی می‌سازد. */
function withCharts(notes: Note[], marks: RawMark[]) {
  const all = [...notes]
  for (const [, from, to, id, title, path, branch] of marks) {
    const mark = { id, title, path, branch }
    const i = all.findIndex((n) => n.from === from && n.to === to)
    if (i < 0) all.push({ from, to, text: '', source: '', charts: [mark] })
    else all[i] = { ...all[i], charts: [...(all[i].charts ?? []), mark] }
  }
  return all
}

export async function loadSurah(surah: number): Promise<Surah> {
  const [ayahs, list, grammar, about, sentences, marks] = await Promise.all([
    files[`./data/surah-${surah}.json`](),
    notes[`./data/explain-${surah}.json`]?.().catch(() => undefined),
    grammars[`./data/words-${surah}.json`]?.().catch(() => undefined),
    loadAbout(surah).catch(() => undefined),
    meanings[`./meanings/${surah}.json`]().catch(() => undefined),
    chartMarks().then((all) => all[surah], () => undefined),
    loadQuranFont(),
  ])
  return {
    about,
    ayahs: ayahs.map((ayah) => ({
      ...ayah,
      meaning: sentences?.[ayah.n - 1],
      notes: withCharts(
        (list ?? []).filter((n) => n[0] === ayah.n)
          .map(([, from, to, text, nozul, source, related]) => ({ from, to, text, nozul, source, related })),
        (marks ?? []).filter((m) => m[0] === ayah.n),
      ),
      grammar: grammar?.at.filter((w) => w[0] === ayah.n)
        .map(([, from, to, i]) => ({ from, to, root: grammar.notes[i][0], text: grammar.notes[i][1] })),
    })),
  }
}
