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

/** رقم‌های فارسی و عربی را به 0 تا 9 برمی‌گرداند. */
export const latinDigits = (text: string) =>
  text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))

/** حرف‌های فارسی و عربی را یکی می‌کند و اعراب، همزهٔ تنها، فاصله و نیم‌فاصله را برمی‌دارد. */
function plain(text: string) {
  return latinDigits(text.normalize('NFC'))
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

/**
 * سوره‌هایی که با نوشته می‌خوانند. اگر شمارهٔ آیه هم نوشته شده باشد (ayah)، فقط سوره‌هایی که آن آیه را دارند؛
 * اگر هیچ‌کدام نداشته باشد، missing همان شماره است و سوره‌ها بی‌شمارهٔ آیه می‌آیند.
 */
export function searchSurahs(text: string): { found: typeof surahs; ayah?: number; missing?: number } {
  const { query, ayah } = split(text)
  const all = matching(query)
  if (ayah === undefined) return { found: all }
  // در «۲:۲۰» عدد اول خود شمارهٔ سوره است، نه شروع ۲۰ و ۲۱.
  const named = /^\d+$/.test(query) ? all.filter((s) => s.id === Number(query)) : all
  const having = named.filter((s) => ayah >= 1 && ayah <= s.ayahs)
  if (having.length) return { found: having, ayah }
  return { found: named, missing: named.length ? ayah : undefined }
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
