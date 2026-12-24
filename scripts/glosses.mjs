// معنی ترکیب‌ها، هر سوره در یک فایل scripts/glosses/N.txt: npm run gloss
//
// هر خط یک آیه است: «سوره:آیه عربی=معنی / عربی=معنی / ...». عربی بی‌اعراب است و باید
// همهٔ کلمه‌های آیه را به‌ترتیب بپوشاند. این معنی‌ها جای معنی quran.com، اصلاح‌ها و
// ترکیب‌های phrases.mjs را می‌گیرند.
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import { bare } from './rules.mjs'

const MAX_WORDS = 4
const DATA = new URL('../src/data/', import.meta.url)
const WAQF = /[\u06D6-\u06D8\u06DA]/

/** نتیجه: Map سوره ← Map آیه ← [[عربی، معنی], ...] */
export async function readGlosses() {
  const surahs = new Map()
  const dir = new URL('glosses/', import.meta.url)
  const files = (await readdir(dir)).sort((a, b) => parseInt(a) - parseInt(b))
  const text = (await Promise.all(files.map((f) => readFile(new URL(f, dir), 'utf8')))).join('\n')
  for (const line of text.split(/\r?\n/).filter((l) => l.trim())) {
    const [, surah, ayah, rest] = /^(\d+):(\d+) (.+)$/.exec(line.trim()) ?? []
    if (!rest) throw new Error(`این خط خوانده نشد: ${line}`)
    if (!surahs.has(+surah)) surahs.set(+surah, new Map())
    if (surahs.get(+surah).has(+ayah)) throw new Error(`${surah}:${ayah} دو بار آمده است`)
    surahs.get(+surah).set(+ayah, rest.split(' / ').map((u) => u.split('=').map((s) => s.trim())))
  }
  return surahs
}

/** معنی‌ها را روی کلمه‌های آیه‌ها می‌نشاند و فهرست اشکال‌ها را برمی‌گرداند. */
export function applyGlosses(surah, ayahs, glosses) {
  const problems = []
  for (const [n, units] of glosses.get(surah) ?? []) {
    const { words } = ayahs[n - 1]
    let i = 0
    for (const [ar, fa] of units) {
      // بعضی «کلمه»های متن خودشان دو تکه‌اند: «بعد ما».
      let got = ''
      let end = i
      while (end < words.length && got.length < ar.length) got = `${got} ${bare(words[end++][0])}`.trim()
      if (got !== ar || !fa) {
        problems.push(`${surah}:${n} «${ar}» نمی‌خواند با «${got}»`)
        break
      }
      if (ar.split(' ').length > MAX_WORDS) problems.push(`${surah}:${n} «${ar}» بیشتر از ${MAX_WORDS} کلمه است`)
      if (words.slice(i, end - 1).some((w) => WAQF.test(w[0]))) problems.push(`${surah}:${n} «${ar}» از روی نشانهٔ وقف رد شده`)
      for (let k = i; k < end; k++) words[k] = k > i ? [words[k][0], fa, 1] : [words[k][0], fa]
      i = end
    }
    if (i < words.length) problems.push(`${surah}:${n} از کلمهٔ ${i + 1} به بعد معنی ندارد`)
  }
  return problems
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const glosses = await readGlosses()
  const problems = []
  const ready = []
  for (const surah of glosses.keys()) {
    const file = new URL(`surah-${surah}.json`, DATA)
    const ayahs = JSON.parse(await readFile(file, 'utf8'))
    problems.push(...applyGlosses(surah, ayahs, glosses))
    ready.push([file, ayahs])
  }
  if (problems.length) {
    console.error(problems.join('\n'))
    process.exit(1)
  }
  for (const [file, ayahs] of ready) await writeFile(file, JSON.stringify(ayahs))
  const lists = [...glosses.values()].flatMap((m) => [...m.values()])
  console.log(`${glosses.size} سوره، ${lists.length} آیه، ${lists.flat().length} معنی`)
}
