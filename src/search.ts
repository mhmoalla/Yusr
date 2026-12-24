import { surahs } from './quran'

/** نام‌های دیگری که فارسی‌زبان‌ها برای بعضی سوره‌ها می‌نویسند. */
const otherNames: Record<number, string[]> = {
  1: ['حمد'],
  9: ['برائت'],
  17: ['بنی اسرائیل'],
  20: ['طاها'],
  36: ['یاسین'],
  38: ['صاد'],
  40: ['مؤمن'],
  50: ['قاف'],
  55: ['رحمان'],
  76: ['دهر'],
  94: ['انشراح'],
  99: ['زلزال'],
  111: ['تبت', 'لهب'],
  112: ['توحید'],
}

/** حرف‌های فارسی و عربی را یکی می‌کند و اعراب، همزهٔ تنها، فاصله و نیم‌فاصله را برمی‌دارد. */
function plain(text: string) {
  return text
    .normalize('NFC')
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ك/g, 'ک')
    .replace(/[يىئ]/g, 'ی')
    .replace(/[ةۀہە]/g, 'ه')
    .replace(/ؤ/g, 'و')
    .replace(/[^\p{L}\p{N}]|[ءـ]/gu, '')
}

const index = surahs.map((surah) => {
  // «القيامة» را هم «قیامه» می‌نویسند و هم «قیامت»؛ «الشورى» را هم «شوری» و هم «شورا».
  const spoken = surah.name.replace(/ة/g, 'ت').replace(/ى/g, 'ا')
  const names = [surah.name, spoken, ...(otherNames[surah.id] ?? [])].map(plain)
  return { surah, names: [...names, ...names.map((n) => n.replace(/^ال/, ''))] }
})

/** سوره‌هایی که نام یا شماره‌شان با نوشته می‌خواند؛ اول نام کامل، بعد شروع نام، بعد وسط نام. */
export function searchSurahs(text: string) {
  const query = plain(text).replace(/^سوره/, '')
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
