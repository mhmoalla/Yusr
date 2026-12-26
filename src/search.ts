import { fa, JUZ_START, surahs } from './quran'
import pages from './data/pages.json'

/** نام‌های دیگری که فارسی‌زبان‌ها برای بعضی سوره‌ها می‌نویسند. */
const otherNames: Record<number, string[]> = {
  1: ['حمد', 'ام الکتاب'],
  9: ['برائت'],
  17: ['بنی اسرائیل'],
  20: ['طاها'],
  36: ['یاسین'],
  38: ['صاد'],
  40: ['مؤمن'],
  50: ['قاف'],
  55: ['رحمان'],
  76: ['دهر', 'هل اتی'],
  78: ['عم'],
  94: ['انشراح', 'الم نشرح'],
  96: ['اقرأ'],
  99: ['زلزال'],
  111: ['تبت', 'لهب'],
  112: ['توحید'],
}

/** رقم‌های فارسی و عربی را به 0 تا 9 برمی‌گرداند. */
export const latinDigits = (text: string) =>
  text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))

/** حرف‌های فارسی و عربی را یکی می‌کند و اعراب، همزهٔ تنها، فاصله و نیم‌فاصله را برمی‌دارد. */
export function plain(text: string) {
  return latinDigits(text.normalize('NFC'))
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ك/g, 'ک')
    .replace(/[يىئ]/g, 'ی')
    .replace(/[ةۀہە]/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/[^\p{L}\p{N}]|[ءـۥۦۧۨ]/gu, '')
}

const index = surahs.map((surah) => {
  // «القيامة» را هم «قیامه» می‌نویسند و هم «قیامت»؛ «الشورى» را هم «شوری» و هم «شورا».
  const spoken = surah.name.replace(/ة/g, 'ت').replace(/ى/g, 'ا')
  const names = [surah.name, spoken, ...(otherNames[surah.id] ?? [])].map(plain)
  return { surah, names: [...names, ...names.map((n) => n.replace(/^ال/, ''))] }
})

/** نام سوره، بدون «سوره» در اول و بدون «آیه» در آخر؛ «آیه»ی نیمه‌نوشته هم حساب است تا فهرست موقع نوشتن خالی نشود. */
const surahPart = (text: string) =>
  plain(text.replace(/[^\p{L}\p{N}][آا](?:[یي](?:[هة][^\p{L}\p{N}]*[یي]?)?)?[^\p{L}\p{N}]*$/u, '')).replace(/^سوره/, '')

/** «بقره ۲۵۵»، «سورهٔ بقره، آیهٔ ۲۵۵»، «۲:۲۵۵» و «آیهٔ ۲۵۵ بقره» را به نام سوره و شمارهٔ آیه می‌شکند. */
function split(text: string): { query: string; ayah?: number } {
  const line = latinDigits(text)
  const nameFirst = /^(.*\P{N})(\d+)[^\p{L}\p{N}]*$/u.exec(line)
  const ayahFirst = /^\s*(?:[آا][یي][هة]\P{L}*?[یي]?)?\P{L}*?(\d+)(\P{N}+)$/u.exec(line)
  const [name, ayah] = nameFirst ? [nameFirst[1], nameFirst[2]] : ayahFirst ? [ayahFirst[2], ayahFirst[1]] : ['', '']
  const query = surahPart(name)
  // «سورهٔ ۲» یا «۲»: عدد شمارهٔ سوره است، نه آیه.
  return query ? { query, ayah: Number(ayah) } : { query: surahPart(text) }
}

/** direct یعنی با زدن کلید جست‌وجو می‌توان به همین نشانی رفت. */
interface Match {
  found: typeof surahs
  ayah?: number
  label?: string
  error?: string
  direct?: boolean
}

const known: Record<string, [number, number, string]> = {
  ایهالکرسی: [2, 255, 'آیت‌الکرسی'],
  ایتالکرسی: [2, 255, 'آیت‌الکرسی'],
  ایهکرسی: [2, 255, 'آیت‌الکرسی'],
  ایهنور: [24, 35, 'آیهٔ نور'],
  ایهتطهیر: [33, 33, 'آیهٔ تطهیر'],
  ایهمباهله: [3, 61, 'آیهٔ مباهله'],
  ایهولایت: [5, 55, 'آیهٔ ولایت'],
  ایهدین: [2, 282, 'آیهٔ دَین'],
  ایهالکمال: [5, 3, 'آیهٔ اکمال'],
  ایهاکمال: [5, 3, 'آیهٔ اکمال'],
  ایهالاسترجاع: [2, 156, 'آیهٔ استرجاع'],
  ایهاسترجاع: [2, 156, 'آیهٔ استرجاع'],
  ایهالملک: [3, 26, 'آیهٔ ملک'],
}

export function searchSurahs(text: string): Match {
  const key = plain(text)
  const jump = (s: number, ayah: number, label: string): Match => ({ found: [surahs[s - 1]], ayah, label, direct: true })
  const address = /^(صفحه|جزء?)?\s*(\d+)$/.exec(latinDigits(text.trim()).replace(/[ِٔ]/g, ''))
  if (address) {
    const juz = address[1]?.startsWith('جز')
    const table = juz ? JUZ_START : pages
    const number = Number(address[2])
    const label = juz ? 'جزء' : 'صفحه'
    const start = table[number - 1]
    return start ? jump(start[0], start[1], `${label} ${fa(number)}`)
      : { found: [], error: `شمارهٔ ${label} را از ۱ تا ${fa(table.length)} بنویس.` }
  }
  if (Object.hasOwn(known, key)) return jump(...known[key])
  const numbered = /^سوره(\d+)$/.exec(latinDigits(text.trim()).replace(/[ِٔ\s]/g, ''))
  if (numbered) {
    const s = surahs[Number(numbered[1]) - 1]
    return s ? { found: [s], direct: true } : { found: [], error: 'شمارهٔ سوره را از ۱ تا ۱۱۴ بنویس.' }
  }
  const { query, ayah } = split(text)
  const all = matching(query)
  if (ayah === undefined) return { found: all, direct: !!query && index.some((r) => r.names.includes(query)) }
  // در «۲:۲۰» عدد اول خود شمارهٔ سوره است، نه شروع ۲۰ و ۲۱.
  const exact = all.filter((s) => index[s.id - 1].names.includes(query))
  const named = /^\d+$/.test(query) ? all.filter((s) => s.id === Number(query)) : exact.length ? exact : all
  const having = named.filter((s) => ayah >= 1 && ayah <= s.ayahs)
  if (having.length) return { found: having, ayah, direct: having.length === 1 }
  return { found: [], error: named.length === 1
    ? `سورهٔ ${named[0].name} فقط ${fa(named[0].ayahs)} آیه دارد.`
    : 'این نشانی پیدا نشد.' }
}

/** سوره‌هایی که نام یا شماره‌شان با نوشته می‌خواند؛ اول نام کامل، بعد شروع نام، بعد وسط نام. */
function matching(query: string) {
  if (!query) return surahs
  return index
    .map(({ surah, names }) => {
      const all = [...names, String(surah.id)]
      const rank = all.includes(query)
        ? 0
        : all.some((n) => n.startsWith(query))
          ? 1
          : names.some((n) => n.includes(query))
            ? 2
            : 3
      return { surah, rank }
    })
    .filter((r) => r.rank < 3)
    .sort((a, b) => a.rank - b.rank)
    .map((r) => r.surah)
}
