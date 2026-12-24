// scripts/explain.json را می‌سنجد و برای برنامه آماده می‌کند: npm run explain
//
// هر مورد توضیح (fa)، شأن نزول (nozul) یا هر دو را دارد و با متن عربی به آیه وصل است،
// نه با شمارهٔ کلمه. اگر متن در آیه نباشد، دو مورد روی یک کلمه بیفتند یا متن بلند باشد،
// چیزی ساخته نمی‌شود. با --list عبارت‌هایی که زیرشان نقطه می‌آید چاپ می‌شود.
// more ادامهٔ توضیح است و فقط در حالت تمام‌صفحه دیده می‌شود. موردی که at آن «سوره:۰» است
// به‌جای عبارت، معرفی سوره (intro) دارد.
import { readFile, writeFile } from 'node:fs/promises'
import { bare } from './rules.mjs'

const DATA = new URL('../src/data/', import.meta.url)
const MAX = 175 // بیشتر از این در فاصلهٔ زیر آیه جا نمی‌شود
const MAX_BOTH = 240 // شأن نزول و توضیح روی هم؛ اگر جا نشود بقیه‌اش در حالت تمام‌صفحه دیده می‌شود
const MAX_MORE = 450 // «بیشتر» فقط در حالت تمام‌صفحه می‌آید و آن‌جا اسکرول نیست
const MAX_INTRO = 330 // معرفی سوره، در صفحهٔ پیش از آیهٔ اول

const json = async (url) => JSON.parse(await readFile(url, 'utf8'))
const list = await json(new URL('explain.json', import.meta.url))

const problems = []
const surahs = new Map()
for (const { at, ar, fa = '', nozul = '', more = '', intro = '', src } of list) {
  const [surah, n] = at.split(':').map(Number)
  if (!surahs.has(surah)) surahs.set(surah, { ayahs: await json(new URL(`surah-${surah}.json`, DATA)), out: [] })
  const { ayahs, out } = surahs.get(surah)

  // هر خط با نام کتاب شروع می‌شود؛ نام کتاب جزو طول متن نیست.
  const bareLength = (text, what) => {
    for (const line of text ? text.split('\n') : []) {
      const book = /^(نمونه|المیزان): /.exec(line)?.[1]
      if (!book) problems.push(`${at} «${what}»: نام کتاب در ابتدای خط نیامده`)
      else if (!src?.includes(book)) problems.push(`${at} «${what}»: ${book} در منبع نیامده`)
    }
    return text.replace(/^(نمونه|المیزان): /gm, '').length
  }

  // «سوره:۰» معرفی خود سوره است، نه توضیح یک عبارت.
  if (n === 0) {
    if (!src) problems.push(`${at}: منبع ندارد`)
    if (!intro) problems.push(`${at}: متن معرفی ندارد`)
    if (out.some((o) => o[0] === 0)) problems.push(`${at}: سوره دو معرفی دارد`)
    const length = bareLength(intro, 'معرفی')
    if (length > MAX_INTRO) problems.push(`${at}: معرفی ${length} نویسه است، حداکثر ${MAX_INTRO}`)
    out.push([0, 0, 0, intro])
    continue
  }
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
  const length = bareLength(fa, ar) + nozul.length
  const max = (fa && nozul) || fa.includes('\n') ? MAX_BOTH : MAX
  if (length > max) problems.push(`${at} «${ar}»: ${length} نویسه است، حداکثر ${max}`)
  const extra = bareLength(more, ar)
  if (extra > MAX_MORE) problems.push(`${at} «${ar}»: «بیشتر» ${extra} نویسه است، حداکثر ${MAX_MORE}`)
  if (out.some((o) => o[0] === n && o[1] <= to && from <= o[2])) problems.push(`${at} «${ar}»: با مورد دیگری روی هم افتاده`)
  out.push(more ? [n, from, to, fa, nozul, more] : nozul ? [n, from, to, fa, nozul] : [n, from, to, fa])
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
for (const [surah, { out }] of surahs) {
  await writeFile(new URL(`explain-${surah}.json`, DATA), JSON.stringify(out))
  const notes = out.filter((o) => o[0])
  const count = (i, label) => (notes.some((o) => o[i]) ? `، ${notes.filter((o) => o[i]).length} ${label}` : '')
  console.log(
    `سورهٔ ${surah}: ${notes.length} عبارت` + count(4, 'شأن نزول') + count(5, '«بیشتر»') + (notes.length < out.length ? '، معرفی سوره' : ''),
  )
}
