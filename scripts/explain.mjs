// scripts/explain.json را می‌سنجد و برای برنامه آماده می‌کند: npm run explain
//
// هر مورد توضیح (fa)، شأن نزول (nozul) یا هر دو را دارد و با متن عربی به آیه وصل است،
// نه با شمارهٔ کلمه. اگر متن در آیه نباشد، دو مورد روی یک کلمه بیفتند یا متن بلند باشد،
// چیزی ساخته نمی‌شود. با --list عبارت‌هایی که زیرشان نقطه می‌آید چاپ می‌شود.
import { readFile, writeFile } from 'node:fs/promises'
import { bare } from './rules.mjs'

const DATA = new URL('../src/data/', import.meta.url)
const MAX = 175 // بیشتر از این در فاصلهٔ زیر آیه جا نمی‌شود
const MAX_BOTH = 240 // شأن نزول و توضیح روی هم؛ اگر جا نشود بقیه‌اش در حالت تمام‌صفحه دیده می‌شود

const json = async (url) => JSON.parse(await readFile(url, 'utf8'))
const list = await json(new URL('explain.json', import.meta.url))

const problems = []
const surahs = new Map()
for (const { at, ar, fa = '', nozul = '', src, related } of list) {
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
  if (process.argv.includes('--list')) console.log(`${at} ${ar} ← ${text.slice(from, to + 1).join(' ')}`)

  if (!src) problems.push(`${at} «${ar}»: منبع ندارد`)
  if (!fa && !nozul) problems.push(`${at} «${ar}»: متن ندارد`)
  // هر خط fa با نام کتاب شروع می‌شود؛ نام کتاب جزو طول متن نیست.
  for (const line of fa ? fa.split('\n') : []) {
    const book = /^(نمونه|المیزان): /.exec(line)?.[1]
    if (!book) problems.push(`${at} «${ar}»: نام کتاب در ابتدای خط نیامده`)
    else if (!src?.includes(book)) problems.push(`${at} «${ar}»: ${book} در منبع نیامده`)
  }
  const length = fa.replace(/^(نمونه|المیزان): /gm, '').length + nozul.length
  const max = (fa && nozul) || fa.includes('\n') ? MAX_BOTH : MAX
  if (length > max) problems.push(`${at} «${ar}»: ${length} نویسه است، حداکثر ${max}`)
  if (out.some((o) => o[0] === n && o[1] <= to && from <= o[2])) problems.push(`${at} «${ar}»: با مورد دیگری روی هم افتاده`)
  const entry = [n, from, to, fa, nozul, src]
  // متن عربی را از خود قرآن بردار تا برای یک آیه نیازی به بارگیری سورهٔ دیگری نباشد.
  if (related) {
    const [s, a] = related.split(':').map(Number)
    const verse = (await json(new URL(`surah-${s}.json`, DATA)))[a - 1]
    const meaning = (await json(new URL(`../meanings/${s}.json`, DATA)))[a - 1]
    if (surah !== 1 || verse?.n !== a || !meaning?.trim()) problems.push(`${at} «${ar}»: آیهٔ مرتبط نادرست است`)
    else entry.push({ surah: s, ayah: a, arabic: verse.words.map(([w]) => w).join(' '), meaning })
  }
  out.push(entry)
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
for (const [surah, { out }] of surahs) {
  await writeFile(new URL(`explain-${surah}.json`, DATA), JSON.stringify(out))
  console.log(`سورهٔ ${surah}: ${out.length} عبارت، ${out.filter((o) => o[4]).length} شأن نزول`)
}
