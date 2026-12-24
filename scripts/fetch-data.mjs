// متن و ترجمهٔ کلمه‌به‌کلمه را از API عمومی quran.com می‌گیرد، قاعده‌ها، اصلاح‌های
// دستی، توضیح‌های کوتاه و ترکیب‌ها را اعمال می‌کند و در src/data می‌نویسد. معنی دو جزء
// اول از scripts/glosses/N.txt می‌آید.
//   node scripts/fetch-data.mjs          همهٔ سوره‌ها
//   node scripts/fetch-data.mjs 2 18     فقط این سوره‌ها
// پاسخ API در node_modules/.cache می‌ماند تا بعد از ویرایش اصلاح‌ها دوباره دانلود
// نشود؛ با --fresh از نو گرفته می‌شود.
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { applyGlosses, readGlosses } from './glosses.mjs'
import { joinPhrases } from './phrases.mjs'
import { addNotes, applyRules, toPersian } from './rules.mjs'

const API = 'https://api.quran.com/api/v4'
const OUT = new URL('../src/data/', import.meta.url)
const CACHE = new URL('../node_modules/.cache/quran/', import.meta.url)
const PARALLEL = 5
const fresh = process.argv.includes('--fresh')

const download = async (path, tries = 4) => {
  try {
    const res = await fetch(API + path, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) throw new Error(`${res.status} ${path}`)
    return await res.json()
  } catch (e) {
    if (tries <= 1) throw e
    await new Promise((r) => setTimeout(r, 1500 * (5 - tries)))
    return download(path, tries - 1)
  }
}

const readJson = async (url, missing) => {
  try {
    return JSON.parse(await readFile(url, 'utf8'))
  } catch (e) {
    if (e.code === 'ENOENT') return missing
    throw e
  }
}

const get = async (path) => {
  const file = new URL(path.replace(/[^a-z0-9]+/gi, '_') + '.json', CACHE)
  const cached = fresh ? null : await readJson(file, null)
  if (cached) return cached
  const data = await download(path)
  await writeFile(file, JSON.stringify(data))
  return data
}

const notes = await readJson(new URL('notes.json', import.meta.url), [])
const phrases = await readJson(new URL('phrases.json', import.meta.url), [])
const glosses = await readGlosses()
const problems = []
const totals = { ayahs: 0, words: 0, fixes: 0, notes: 0, phrases: 0 }

async function build({ id, verses_count }) {
  const ayahs = []
  for (let page = 1; page; ) {
    const data = await get(
      `/verses/by_chapter/${id}?language=fa&words=true&word_fields=text_qpc_hafs&per_page=50&page=${page}`,
    )
    for (const v of data.verses) {
      const words = v.words
        .filter((w) => w.char_type_name === 'word')
        .map((w) => [w.text_qpc_hafs, toPersian(w.translation?.text ?? '')])
      ayahs.push({
        n: v.verse_number,
        end: v.words.find((w) => w.char_type_name === 'end').text_qpc_hafs,
        words,
      })
    }
    page = data.pagination.next_page
  }
  if (ayahs.length !== verses_count || ayahs.some((a, i) => a.n !== i + 1 || !a.words.length))
    throw new Error(`آیه‌های سورهٔ ${id} کامل نیستند: ${ayahs.length} از ${verses_count}`)

  for (const a of ayahs) applyRules(a.words)

  // اصلاح‌های دستی: کلید «آیه:شمارهٔ کلمه». source می‌گوید با ترجمهٔ نمونه/المیزان
  // سنجیده شده (book) یا آیه در جلد ۱ این دو کتاب نبوده است (none).
  const corrections = await readJson(new URL(`corrections-${id}.json`, import.meta.url), {})
  for (const [key, { word, fa }] of Object.entries(corrections)) {
    const [a, p] = key.split(':').map(Number)
    const target = ayahs[a - 1]?.words[p - 1]
    if (target?.[0] !== word) throw new Error(`اصلاح ${id}:${key} با متن نمی‌خواند: ${word} / ${target?.[0]}`)
    target[1] = fa
  }

  for (const a of ayahs) {
    totals.notes += addNotes(a.words, notes)
    totals.phrases += joinPhrases(id, a.n, a.words, phrases)
  }
  problems.push(...applyGlosses(id, ayahs, glosses))
  for (const a of ayahs) {
    a.words.forEach(([ar, fa], i) => {
      if (!ar || !/[آ-ی]/.test(fa) || /[a-z0-9<>?]/i.test(fa)) problems.push(`${id}:${a.n}:${i + 1} ${ar} → "${fa}"`)
    })
  }

  await writeFile(new URL(`surah-${id}.json`, OUT), JSON.stringify(ayahs))
  totals.ayahs += ayahs.length
  totals.words += ayahs.reduce((s, a) => s + a.words.length, 0)
  totals.fixes += Object.keys(corrections).length
}

await mkdir(OUT, { recursive: true })
await mkdir(CACHE, { recursive: true })
const { chapters } = await get('/chapters?language=fa')
await writeFile(
  new URL('surahs.json', OUT),
  JSON.stringify(chapters.map((c) => ({ id: c.id, name: c.name_arabic, ayahs: c.verses_count }))),
)

const wanted = process.argv
  .slice(2)
  .filter((a) => /^\d+$/.test(a))
  .map(Number)
const queue = chapters.filter((c) => !wanted.length || wanted.includes(c.id))
const count = queue.length
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    for (let c; (c = queue.shift()); ) await build(c)
  }),
)

console.log(`${count} سوره، ${totals.ayahs} آیه، ${totals.words} کلمه، ${totals.fixes} اصلاح، ${totals.notes} توضیح، ${totals.phrases} ترکیب`)
console.log(`کلمه‌های بی‌ترجمه یا مشکوک: ${problems.length}`)
problems.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).forEach((p) => console.log(' ', p))
if (problems.length) process.exitCode = 1
