// scripts/explain.json را می‌سنجد و برای برنامه آماده می‌کند: npm run explain
//
// هر توضیح با متن عربی به آیه وصل است، نه با شمارهٔ کلمه. اگر متن در آیه نباشد،
// دو توضیح روی یک کلمه بیفتند یا توضیح بلند باشد، چیزی ساخته نمی‌شود.
import { readFile, writeFile } from 'node:fs/promises'
import { bare } from './rules.mjs'

const DATA = new URL('../src/data/', import.meta.url)
const MAX = 175 // بیشتر از این در فاصلهٔ زیر آیه جا نمی‌شود

const json = async (url) => JSON.parse(await readFile(url, 'utf8'))
const list = await json(new URL('explain.json', import.meta.url))

const problems = []
const surahs = new Map()
for (const { at, ar, fa, src } of list) {
  const [surah, n] = at.split(':').map(Number)
  if (!surahs.has(surah)) surahs.set(surah, { ayahs: await json(new URL(`surah-${surah}.json`, DATA)), out: [] })
  const { ayahs, out } = surahs.get(surah)
  const { words } = ayahs[n - 1]
  const text = words.map((w) => bare(w[0]))
  const want = ar.split(' ')

  const found = text.flatMap((_, i) => (want.every((w, k) => text[i + k] === w) ? [i] : []))
  if (found.length !== 1) {
    problems.push(`${at} «${ar}»: ${found.length ? 'در آیه چند بار آمده' : 'در آیه پیدا نشد'}`)
    continue
  }
  // کلمه‌های یک ترکیب با هم جابه‌جا می‌شوند، پس نصف نمی‌شوند.
  let from = found[0]
  let to = from + want.length - 1
  while (words[from][2]) from--
  while (words[to + 1]?.[2]) to++

  if (!src) problems.push(`${at} «${ar}»: منبع ندارد`)
  if (fa.length > MAX) problems.push(`${at} «${ar}»: ${fa.length} نویسه است، حداکثر ${MAX}`)
  if (out.some((o) => o[0] === n && o[1] <= to && from <= o[2])) problems.push(`${at} «${ar}»: با توضیح دیگری روی هم افتاده`)
  out.push([n, from, to, fa])
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
for (const [surah, { out }] of surahs) {
  await writeFile(new URL(`explain-${surah}.json`, DATA), JSON.stringify(out))
  console.log(`سورهٔ ${surah}: ${out.length} توضیح`)
}
