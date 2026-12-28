// scripts/words.json را می‌سنجد و برای برنامه آماده می‌کند: npm run words
//
// هر مورد ریشه (root) و نکتهٔ صرفی یا نحوی (fa) یک یا چند کلمه است که همراه معنی کلمه زیر آیه می‌آید.
// at یک یا چند آیه است (با فاصله) و ar متن عربی است، نه شمارهٔ کلمه. «إل ياسين» یک کلمه است و سر هم نوشته می‌شود.
// all یعنی نکته به آیه بند نیست و هر جای قرآن که عین همان کلمه (با «و» و «ف» یا بی آن) آمده نشان داده می‌شود؛ اگر متن باشد،
// فقط همان بخش از آیهٔ اول. not آیه‌هایی است که کلمه در آن‌ها معنی دیگری دارد.
// src فقط برای بررسی است و در برنامه نشان داده نمی‌شود، پس در خروجی هم نمی‌آید.
//
// node scripts/words.mjs --spread  می‌گوید هر نکتهٔ all به کدام آیه‌ها رسیده است.
import { readFile, writeFile } from 'node:fs/promises'
import { bare } from './rules.mjs'

const DATA = new URL('../src/data/', import.meta.url)
const MAX = 175 // مثل توضیح‌ها: بیشتر از این زیر آیه جا نمی‌شود
const ROOT = /^[ء-ي]( [ء-ي]){2,3}(، [ء-ي]( [ء-ي]){2,3})*$/
const SOURCE = /^(نمونه|المیزان) [۰-۹]+\/[۰-۹]+(، (نمونه|المیزان) [۰-۹]+\/[۰-۹]+)*$/

/**
 * کلمه با اعرابش، بی آنچه به جای کلمه در جمله بند است: نشانهٔ وقف و مد، سکون، تشدیدِ ادغام در حرف اول
 * و حرکت آخر. پس «كَصَيِّبٍ» و «كَصَيِّبٖ» یکی‌اند، ولی «خَلَقَ» و «خَلۡقِ» نه.
 */
const voweled = (s) =>
  s
    .replace(/[^\u0621-\u063A\u0641-\u0652\u0656\u0657\u065E\u0670\u0671]/g, '')
    .replace(/\u0652/g, '')
    .replace(/^(.)\u0651/, '$1')
    .replace(/[\u064B-\u0650\u0656\u0657\u065E]+$/, '')
    .replace(/[إؤ]$/, 'أ')

const json = async (url) => JSON.parse(await readFile(url, 'utf8'))
const list = await json(new URL('words.json', import.meta.url))
const surahs = []
for (let id = 1; id <= 114; id++) {
  const ayahs = await json(new URL(`surah-${id}.json`, DATA))
  surahs.push({
    id,
    out: [],
    ayahs: ayahs.map(({ n, words }) => ({ n, taken: [], text: words.map((w) => bare(w[0]).replace(/\s/g, '')), voweled: words.map((w) => voweled(w[0])) })),
  })
}
const find = (text, want) => text.flatMap((_, i) => (want.every((w, k) => text[i + k] === w) ? [i] : []))
/** «و» و «ف» عطف جزو کلمه نیست: نکتهٔ «والفتنة» برای «الفتنة» هم هست و برعکس. حرف اول خود ریشه برداشته نمی‌شود. */
const AND = /^[وف]\u064E(?=..)/
const findForm = (text, [first, ...rest], root) => {
  const base = root && AND.test(first) && first[0] !== root[0] ? first.replace(AND, '') : first
  return [base, 'و\u064E' + base, 'ف\u064E' + base].flatMap((w) => find(text, [w, ...rest]))
}

const problems = []
const place = (surah, ayah, from, length, item) => {
  const at = Array.from({ length }, (_, k) => from + k)
  if (at.some((i) => ayah.taken[i])) return false
  for (const i of at) ayah.taken[i] = true
  surah.out.push([ayah.n, from, from + length - 1, item])
  return true
}
for (const item of list) {
  const { at, ar, root = '', fa, src, all, not = '' } = item
  if (!fa) problems.push(`${at} «${ar}»: متن ندارد`)
  else if (fa.length > MAX) problems.push(`${at} «${ar}»: ${fa.length} نویسه است، حداکثر ${MAX}`)
  if (root && !ROOT.test(root)) problems.push(`${at} «${ar}»: ریشهٔ «${root}» درست نوشته نشده`)
  if (!SOURCE.test(src ?? '')) problems.push(`${at} «${ar}»: منبع ندارد`)
  if (not && !all) problems.push(`${at} «${ar}»: not بی all معنی ندارد`)
  for (const verse of at.split(' ')) {
    const [id, n] = verse.split(':').map(Number)
    const surah = surahs[id - 1]
    const ayah = surah.ayahs[n - 1]
    const want = ar.split(' ')
    const found = find(ayah.text, want)
    if (!found.length) problems.push(`${verse} «${ar}»: در آیه پیدا نشد`)
    // کلمه‌ای که در آیه تکرار شده همه‌جا همان نکته را دارد؛ برای نکتهٔ مخصوص یکی، کلمهٔ کنارش هم در ar بیاید.
    // برخلاف explain.mjs، ترکیب کامل نمی‌شود: نکته مال همان کلمه است، نه همسایه‌اش.
    for (const from of found)
      if (!place(surah, ayah, from, want.length, item)) problems.push(`${verse} «${ar}»: با مورد دیگری روی هم افتاده`)
  }
}

// نکته‌های همه‌جایی، بعد از نکته‌های خود آیه‌ها تا جای آن‌ها را نگیرند؛ اول عبارت بلندتر، و میان دو نکته برای یک کلمه، اول نکتهٔ همان سوره.
const spread = list
  .filter((item) => item.all)
  .map((item) => {
    const [id, n] = item.at.split(' ')[0].split(':').map(Number)
    const ayah = surahs[id - 1].ayahs[n - 1]
    const want = (item.all === true ? item.ar : item.all).split(' ')
    const [from] = find(ayah.text, want)
    if (from === undefined) problems.push(`${item.at} «${item.all}»: all در آیه پیدا نشد`)
    return { item, id, not: (item.not ?? '').split(' '), form: ayah.voweled.slice(from, from + want.length), reached: [] }
  })
  .sort((a, b) => b.form.length - a.form.length)
if (!problems.length)
  for (const surah of surahs)
    for (const same of [true, false])
      for (const s of spread) {
        if ((s.id === surah.id) !== same) continue
        for (const ayah of surah.ayahs) {
          const verse = `${surah.id}:${ayah.n}`
          if (s.not.includes(verse)) continue
          for (const from of findForm(ayah.voweled, s.form, s.item.root)) if (place(surah, ayah, from, s.form.length, s.item)) s.reached.push(verse)
        }
      }

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
if (process.argv.includes('--spread'))
  for (const { item, reached } of spread) console.log(`${item.at} «${item.all === true ? item.ar : item.all}» ${reached.length}: ${reached.join(' ')}`)

let total = 0
for (const { id, out } of surahs) {
  out.sort((a, b) => a[0] - b[0] || a[1] - b[1])
  // متن هر نکته یک بار می‌آید و جاهایش با شماره به آن اشاره می‌کنند.
  const key = ({ root = '', fa }) => JSON.stringify([root, fa])
  const texts = [...new Set(out.map(([, , , item]) => key(item)))]
  const at = out.map(([n, from, to, item]) => [n, from, to, texts.indexOf(key(item))])
  await writeFile(new URL(`words-${id}.json`, DATA), JSON.stringify({ notes: texts.map((t) => JSON.parse(t)), at }))
  total += out.length
}
console.log(`${list.length} نکته، ${total} جا در قرآن`)
