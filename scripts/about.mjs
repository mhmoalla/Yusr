// scripts/about/N.json را می‌سنجد و برای برنامه آماده می‌کند: npm run about
//
// هر پرونده صفحهٔ «دربارهٔ سوره» است: چند خط کلیات (intro)، بخش‌های سوره به ترتیب آیه (parts)
// و چند پرسش و پاسخ (qa). بخش‌ها سیاق را نشان می‌دهند: هر آیه در یک بخش است و متن هر بخش
// می‌گوید این آیه‌ها چه می‌گویند و به آیه‌های قبل چه ربطی دارند. اگر چیزی کم باشد، بخش‌ها
// همهٔ آیه‌ها را نپوشانند یا متنی بلند باشد، چیزی ساخته نمی‌شود.
import { readdir, readFile, writeFile } from 'node:fs/promises'

const DATA = new URL('../src/data/', import.meta.url)
const DIR = new URL('about/', import.meta.url)
const MAX_INTRO = 330
const MAX_TITLE = 24 // کنار نام سوره، پایین صفحهٔ آیه می‌آید
const MAX_PART = 175 // مثل توضیح عبارت، زیر آیه می‌آید
const MAX_QUESTION = 70
const MAX_ANSWER = 450
const MAX_QUESTIONS = 6 // صفحهٔ بلند خوانده نمی‌شود

const json = async (url) => JSON.parse(await readFile(url, 'utf8'))
const problems = []
const done = []

for (const file of (await readdir(DIR)).sort((a, b) => parseInt(a) - parseInt(b))) {
  const surah = Number(/^(\d+)\.json$/.exec(file)?.[1])
  if (!surah) continue
  const { intro = '', src, parts = [], qa = [] } = await json(new URL(file, DIR))
  const count = (await json(new URL(`surah-${surah}.json`, DATA))).length
  const bad = (what) => problems.push(`سورهٔ ${surah}: ${what}`)

  // هر خط با نام کتاب شروع می‌شود؛ نام کتاب جزو طول متن نیست.
  const bareLength = (text, source, what) => {
    for (const line of text.split('\n')) {
      const book = /^(نمونه|المیزان): /.exec(line)?.[1]
      if (!book) bad(`${what}: نام کتاب در ابتدای خط نیامده`)
      else if (!source?.includes(book)) bad(`${what}: ${book} در منبع نیامده`)
    }
    return text.replace(/^(نمونه|المیزان): /gm, '').length
  }

  if (!src) bad('منبع ندارد')
  if (!intro) bad('کلیات ندارد')
  else if (bareLength(intro, src, 'کلیات') > MAX_INTRO) bad(`کلیات بلند است، حداکثر ${MAX_INTRO} نویسه`)

  let next = 1
  for (const { from, to, title = '', fa = '' } of parts) {
    const where = `بخش ${from}–${to}`
    if (from !== next || !(to >= from)) bad(`${where}: باید از آیهٔ ${next} شروع شود`)
    if (!title || title.length > MAX_TITLE) bad(`${where}: عنوان ${title.length} نویسه است، حداکثر ${MAX_TITLE}`)
    if (!fa || fa.length > MAX_PART) bad(`${where}: متن ${fa.length} نویسه است، حداکثر ${MAX_PART}`)
    next = to + 1
  }
  if (next !== count + 1) bad(`بخش‌ها تا آیهٔ ${next - 1} آمده‌اند، سوره ${count} آیه دارد`)

  if (qa.length > MAX_QUESTIONS) bad(`${qa.length} پرسش دارد، حداکثر ${MAX_QUESTIONS}`)
  for (const { q = '', a = '', src: source } of qa) {
    const where = `پرسش «${q}»`
    if (!source) bad(`${where}: منبع ندارد`)
    if (!q || q.length > MAX_QUESTION) bad(`${where}: ${q.length} نویسه است، حداکثر ${MAX_QUESTION}`)
    if (!a) bad(`${where}: پاسخ ندارد`)
    else if (bareLength(a, source, where) > MAX_ANSWER) bad(`${where}: پاسخ بلند است، حداکثر ${MAX_ANSWER} نویسه`)
  }

  done.push({
    surah,
    out: {
      intro,
      parts: parts.map(({ from, to, title, fa }) => [from, to, title, fa]),
      qa: qa.map(({ q, a }) => [q, a]),
    },
  })
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}
for (const { surah, out } of done) {
  await writeFile(new URL(`about-${surah}.json`, DATA), JSON.stringify(out))
  console.log(`سورهٔ ${surah}: ${out.parts.length} بخش، ${out.qa.length} پرسش`)
}
