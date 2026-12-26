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
await writeFile(new URL('search.json', dir), JSON.stringify(entries))
