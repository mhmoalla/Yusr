// scripts/charts.json را می‌سنجد و برای برنامه آماده می‌کند: npm run charts
//
// همهٔ نمودارها یک ساختار دارند: موضوع، چند بخش (branches) و در هر بخش چند آیه (ayahs).
// name برچسب یک‌خطی آیه است و do، اگر باشد، کاری که در آن موقعیت می‌شود: «خشم: خویشتن‌داری».
// آیه با متن عربی عبارت (ar) به کلمه‌ها وصل است و text تکه‌ای از معنی همان آیه در src/meanings است.
// نموداری که draft دارد مثل بقیه سنجیده می‌شود، ولی به برنامه نمی‌رود.
// اگر عبارتی پیدا نشود، text عین معنی نباشد یا با توضیحی نصفه روی هم بیفتد، چیزی ساخته نمی‌شود.
import { readFile, writeFile } from 'node:fs/promises'
import { bare } from './rules.mjs'

const DATA = new URL('../src/data/', import.meta.url)
const MAX_TITLE = 24
const MAX_AYAHS = 7
const MAX_NAME = 20 // با do روی هم؛ برچسب باید یک خط بماند
const MAX_TEXT = 140 // دو سه خط در گوشی
const MAX_CHARTS = 2 // زیر توضیح یک عبارت؛ بیشتر از این دکمه‌ها جا نمی‌شوند

const files = new Map()
const read = (path) => {
  if (!files.has(path)) files.set(path, readFile(new URL(path, DATA), 'utf8').then(JSON.parse))
  return files.get(path)
}

const problems = []
/** سوره ← [آیه، از کلمهٔ، تا کلمهٔ، شناسهٔ نمودار، نام نمودار، شمارهٔ بخش، برچسب آیه] */
const marks = {}

async function ayahOf({ at, ar, name, do: action, text, src }, chart, path) {
  const [surah, n] = at.split(':').map(Number)
  const bad = (what) => problems.push(`${chart.title}، ${at} «${ar}»: ${what}`)
  const words = (await read(`surah-${surah}.json`))[n - 1]?.words
  if (!words) return bad('نشانی نیست')
  const plain = words.map((w) => bare(w[0]))
  const want = ar.split(' ')
  const found = plain.flatMap((_, i) => (want.every((w, k) => plain[i + k] === w) ? [i] : []))
  if (found.length !== 1) return bad(found.length ? 'در آیه چند بار آمده' : 'در آیه پیدا نشد')
  // کلمه‌های یک ترکیب با هم جابه‌جا می‌شوند، پس نصف نمی‌شوند.
  let from = found[0]
  let to = from + want.length - 1
  while (words[from][2]) from--
  while (words[to + 1]?.[2]) to++

  const meaning = (await read(`../meanings/${surah}.json`))[n - 1]
  const start = meaning.indexOf(text)
  if (start < 0) bad('text عین معنی آیه نیست')
  const label = [name, action].filter(Boolean).join(': ')
  if (!name || label.length > MAX_NAME) bad(`برچسب «${label}» خالی یا بلند است`)
  if (text.length > MAX_TEXT) bad(`${text.length} نویسه است، حداکثر ${MAX_TEXT}`)
  if (!/^(نمونه|المیزان) [۰-۹]+\/[۰-۹]+(، المیزان [۰-۹]+\/[۰-۹]+)?$/.test(src ?? '')) bad('منبع درست نیست')
  // یک عبارت یک نقطه‌چین و یک کشیدن دارد؛ توضیح و نمودارش باید روی همان کلمه‌ها باشند.
  for (const [an, f, t] of await read(`explain-${surah}.json`))
    if (an === n && f <= to && from <= t && (f !== from || t !== to)) bad('با توضیحی نصفه روی هم افتاده')
  const list = (marks[surah] ??= [])
  for (const [an, f, t, id] of list) {
    if (an !== n || f > to || from > t) continue
    if (f !== from || t !== to) bad('با عبارت نمودار دیگری نصفه روی هم افتاده')
    else if (id === chart.id) bad('در همین نمودار دو بار آمده')
  }
  if (list.filter((m) => m[0] === n && m[1] === from && m[2] === to).length >= MAX_CHARTS) bad(`در بیش از ${MAX_CHARTS} نمودار آمده؛ عبارت دیگری از آیه را بردار`)
  list.push([n, from, to, chart.id, chart.title, path, label])
  // پرانتزی که وسطش بریده شده در نمودار بی‌معنی است.
  const shown = text.replace(/ \([^)]*$/, '').replace(/[،؛]$/, '')
  const done = /[.!؟»]$/.test(shown) || start + text.length === meaning.length
  // نقل‌قولی که آخرش بریده شده بسته می‌شود؛ آن که اولش بریده شده باید از جای دیگری شروع شود.
  const quotes = shown.split('«').length - shown.split('»').length
  if (quotes < 0) bad('گیومه نصفه است')
  const end = (done ? '' : '…') + '»'.repeat(Math.max(quotes, 0))
  return [surah, n, from, shown + end, name, ...(action ? [action] : [])]
}

async function branchOf({ title, ayahs }, chart, path) {
  if (!title || title.length > MAX_TITLE) problems.push(`${chart.title}: عنوان «${title}» خالی یا بلند است`)
  // بیشتر از این، نقشه در گوشی کوتاه جا نمی‌شود.
  if (!ayahs?.length || ayahs.length > MAX_AYAHS) problems.push(`${chart.title} › ${title}: باید ۱ تا ${MAX_AYAHS} آیه داشته باشد`)
  const out = { title, ayahs: [] }
  for (const a of ayahs ?? []) out.ayahs.push(await ayahOf(a, chart, path))
  return out
}

const out = []
for (const chart of JSON.parse(await readFile(new URL('charts.json', import.meta.url), 'utf8'))) {
  if (!/^[a-z]+$/.test(chart.id)) problems.push(`${chart.title}: شناسه باید حروف کوچک لاتین باشد`)
  const branches = []
  for (const [i, b] of chart.branches.entries()) branches.push(await branchOf(b, chart, String(i)))
  if (!chart.draft) out.push([chart.id, { title: chart.title, branches }])
  else for (const n in marks) if (!(marks[n] = marks[n].filter((m) => m[3] !== chart.id)).length) delete marks[n]
}
if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
for (const [id, chart] of out) await writeFile(new URL(`chart-${id}.json`, DATA), JSON.stringify(chart))
await writeFile(new URL('charts.json', DATA), JSON.stringify(marks))
console.log(`${out.length} نمودار، ${Object.values(marks).flat().length} عبارت`)
