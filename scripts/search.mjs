// فهرست سبک برای جست‌وجو، بدون دریافت جداگانهٔ ۱۱۴ سوره
import { readFile, writeFile } from 'node:fs/promises'
const dir = new URL('../src/data/', import.meta.url)
const read = async (file) => JSON.parse(await readFile(new URL(file + '.json', dir), 'utf8'))
const entries = []
for (const { id, ayahs } of await read('surahs')) {
  const meanings = await read('../meanings/' + id)
  if (meanings.length !== ayahs || meanings.some((t) => !t.trim())) throw Error('معنی ناقص سورهٔ ' + id)
  const about = await read('about-' + id)
  for (const [from, , title, text] of about.parts) entries.push([id, from, 'topic', title, text])
  about.qa.forEach(([q], i) => entries.push([id, i + 1, 'question', q]))
  for (const { n, words } of await read('surah-' + id)) {
    // همزهٔ روی خط و «ی» کوچک حرف‌اند، نه اعراب: «شَيۡـًٔا» ← «شيئا»، «إِبۡرَٰهِـۧمَ» ← «إبرٰهيم»
    const ar = words.map(([word]) => word).join(' ')
      .replace(/ـ[\u064b-\u0653\u06e1]*\u0654/g, 'ئ').replace(/\u06e7/g, 'ي')
      .replace(/[\u064b-\u065f\u06d6-\u06edـ]/g, '').replace(/ٱ/g, 'ا').trim().replace(/\s+/g, ' ')
    entries.push([id, n, 'verse', ar, meanings[n - 1]])
  }
}

// موضوع‌های زندگی (scripts/topics.json): نشانی هر آیه و جایی از معنی که پیش‌نمایش از آن شروع می‌شود
const meaning = new Map(entries.filter(([, , kind]) => kind === 'verse').map(([s, n, , , text]) => [s + ':' + n, text]))
const taken = new Map()
const errors = []
const topics = (await read('../../scripts/topics')).map(({ title, words, ayahs }) => {
  for (const word of new Set([title, ...words])) {
    const key = word.replace(/[\s\u200c]/g, '')
    if (key.length < 2) errors.push(`${title}: واژهٔ خالی یا یک‌حرفی`)
    if (taken.has(key)) errors.push(`«${word}» هم در «${taken.get(key)}» است و هم در «${title}»`)
    taken.set(key, title)
  }
  if (!ayahs.length || new Set(ayahs.map(({ at }) => at)).size !== ayahs.length) errors.push(`${title}: بی‌آیه یا آیهٔ تکراری`)
  return [title, words, ayahs.map(({ at, from = '', src }) => {
    const text = meaning.get(at)
    const start = text?.indexOf(from) ?? -1
    if (!text) errors.push(`${title}: نشانی ${at} نیست`)
    else if (start < 0) errors.push(`${title}: «${from}» در معنی ${at} نیست`)
    if (!/^(نمونه|المیزان) [۰-۹]+\/[۰-۹]+(، المیزان [۰-۹]+\/[۰-۹]+)?$|^افزوده$/.test(src)) errors.push(`${title}: منبع ${at} درست نیست`)
    return [...at.split(':').map(Number), start]
  })]
})
if (errors.length) throw Error('scripts/topics.json\n' + errors.join('\n'))

await writeFile(new URL('search.json', dir), JSON.stringify(entries))
await writeFile(new URL('topics.json', dir), JSON.stringify(topics))
