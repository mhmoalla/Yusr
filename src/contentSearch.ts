import raw from './data/search.json'
import rawTopics from './data/topics.json'
import { plain } from './search'

type Kind = 'verse' | 'question' | 'topic'
type Entry = [number, number, Kind, string, string?]

/** کلمه‌هایی که امروز هم بی‌الف نوشته می‌شوند: ذلک، هذا، لکن، الرحمن، اله، اولئک، هؤلاء */
const SHORT = /ذٰل|هٰذ|هٰؤ|لٰك|رحمٰن|إلٰه|أولٰئ/

/**
 * رسم قرآن را به املای امروز برمی‌گرداند تا با نوشتهٔ کاربر بخواند:
 * «العٰلمين» ← «العالمین»، «الصلوٰة» ← «الصلاة»، «هدىٰهم» ← «هداهم»، «موسىٰ» ← «موسی»
 */
const modern = (text: string) =>
  plain(
    // فقط کلمه‌های الف‌دار عوض می‌شوند و plain یک بار روی کل متن می‌رود، تا اولین جست‌وجو مکث نکند.
    text.replace(/\S*ٰ\S*/g, (word) =>
      SHORT.test(word)
        ? word
        : word
            .replace(/وٰا|وٰ(?=ة)|ىٰ(?=\p{L})/gu, 'ا')
            .replace(/ىٰ/g, 'ى')
            .replace(/ٰ/g, 'ا'),
    ),
  )

const prepare = ([surah, n, kind, title, body]: Entry) => ({
  surah, n, kind, title, body, primary: plain(title), secondary: plain(body ?? ''),
  // همان متن با املای امروز، فقط برای متن عربی
  today: kind === 'verse' ? modern(title) : '',
})

// تکه‌تکه آماده می‌شود تا کاربر وسط نوشتن معطل نماند؛ import این پرونده بعد از آماده شدن همه‌اش تمام می‌شود.
const entries = raw as Entry[]
const index: ReturnType<typeof prepare>[] = []
while (index.length < entries.length) {
  index.push(...entries.slice(index.length, index.length + 300).map(prepare))
  await new Promise((next) => setTimeout(next))
}

const cut = (text: string, start: number) =>
  (start ? '… ' : '') + (text.length > start + 110 ? text.slice(start, start + 110).replace(/\s+\S*$/, '') + ' …' : text.slice(start))

const verses = new Map(entries.filter(([, , kind]) => kind === 'verse').map(([surah, n, , , body]) => [surah + ':' + n, body!]))
const topics = (rawTopics as unknown as [string, string[], [number, number, number][]][]).map(([title, words, ayahs]) => ({
  title,
  keys: [title, ...words].map(plain),
  ayahs: ayahs.map(([surah, n, start]) => ({ surah, n, preview: cut(verses.get(surah + ':' + n)!, start) })),
}))

/** «آیه‌های دربارهٔ صبر در قرآن» ← «صبر»؛ «دروغ گفتن» ← «دروغ» */
const LEAD = /^(ایه|ایات|ایه?های|های|ایهای|ی|درباره|دربارهی|در|مورد|راجع|به|موضوع|داستان|قصه|قصهی|ماجرای|حضرت)$/
const TAIL = /^(کردن|گرفتن|دادن|گفتن|خوردن|داشتن|زدن|خواندن)$/

/** موضوع‌هایی که نوشته نام یا هم‌معنی آن‌هاست. وسط کلمه و عبارت بلندتر حساب نمی‌شود: «نماز ابراهیم» دنبال چیز دیگری است. */
export function findTopics(query: string) {
  const parts = query.split(/[\s\u200c]+/).map(plain).filter(Boolean)
  while (parts.length > 1 && LEAD.test(parts[0])) parts.shift()
  const topic = parts.join('').replace(/(.{2,})درقران$/, '$1')
  const forms = [plain(query), topic, parts.length > 1 && TAIL.test(parts.at(-1)!) ? parts.slice(0, -1).join('') : topic]
  for (const form of forms) {
    const exact = topics.filter(({ keys }) => keys.includes(form))
    if (exact.length) return exact
  }
  // کلمهٔ نیمه‌نوشته، از چهار حرف؛ با سه حرف «غیب» به «غیبت» می‌رسد.
  return topic.length < 4 || LEAD.test(topic) ? [] : topics.filter(({ keys }) => keys.some((key) => key.startsWith(topic))).slice(0, 2)
}

// فقط جست‌وجوی متن این فایل را بارگیری می‌کند. عبارت دقیق جلوتر از واژه‌های پراکنده می‌آید.
export function findContent(query: string) {
  // «اللیل» و «اللذین» در قرآن با یک لام است و «السموات» را با دو الف هم می‌نویسند.
  const clean = query
    .replace(/حضرت\s+/g, '')
    .replace(/الل(?=[یي]ل|ذ)/g, 'ال')
    .replace(/سموات/g, 'سماوات')
  const key = plain(clean)
  const terms = clean.split(/\s+/).map(plain).filter((t) => t.length > 1 && !['چرا', 'را', 'در', 'به', 'از'].includes(t))
  const results = []
  for (const { surah, n, kind, title, body, primary, secondary, today } of index) {
    const old = primary.indexOf(key)
    const at = old < 0 ? today.indexOf(key) : old
    const other = secondary.indexOf(key)
    const has = (t: string) => primary.includes(t) || today.includes(t) || secondary.includes(t)
    if (at < 0 && other < 0 && !(terms.length > 1 && terms.every(has))) continue
    const rank = at === 0 ? 0 : at > 0 ? 1 : other >= 0 ? 2 : 3
    const arabic = kind === 'verse' && at >= 0
    const text = kind === 'verse' && !arabic ? body! : title
    const position = arabic ? at : other
    // آیات بلند را از نزدیکی عبارت پیدا شده نشان بده.
    let start = 0
    if (kind === 'verse' && position > 36) {
      const form = arabic && old < 0 ? modern : plain
      let left = position - 22
      for (const word of text.split(' ')) {
        left -= form(word).length
        if (left < 0) break
        start += word.length + 1
      }
    }
    results.push({ surah, n, kind, arabic, rank, preview: cut(text, start) })
  }
  // خود عبارت عربی پیدا شده است؛ آیه‌هایی که فقط همین کلمه‌ها را پراکنده دارند نتیجه را شلوغ می‌کنند.
  const phrase = results.some((r) => r.arabic)
  return results.filter((r) => !(phrase && r.rank === 3 && r.kind === 'verse')).sort((a, b) => a.rank - b.rank)
}
