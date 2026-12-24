// معنی عبارت‌ها را از متن ترجمهٔ حسین انصاریان می‌سازد و در scripts/glosses/N.txt می‌نویسد.
//   npm run ansarian -- 78-114     فقط این سوره‌ها
//   npm run ansarian               همهٔ قرآن
//
// scripts/ansarian/*.txt    متن ترجمه: «سوره|آیه|متن»، یا ۶۲۳۶ خط به ترتیب آیه‌ها
// scripts/ansarian/map.txt  هر عبارت به کدام کلمه‌های ترجمه وصل است:
//                           «سوره:آیه اثر عربی=شماره‌ها / عربی=شماره‌ها / ...»
//                           «اثر» کوتاه‌شدهٔ متن همان آیه است؛ اگر نخواند، متن فرق کرده.
// scripts/ansarian/fixes.txt غلط‌های تایپی متن: «سوره:آیه شماره درست». «|» کلمهٔ
//                           چسبیده را دو تکه می‌کند تا به دو عبارت برسد (4.1 و 4.2).
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const DIR = new URL('ansarian/', import.meta.url)
const OWN = ['map.txt', 'fixes.txt']
const AYAHS = 6236

const lines = async (name) =>
  (await readFile(new URL(name, DIR), 'utf8')).replace(/^\uFEFF/, '').split(/\r?\n/).filter((l) => l.trim())
const mark = (tokens) => createHash('sha1').update(tokens.join(' ')).digest('hex').slice(0, 8)

/** فاصلهٔ «می شود» و «کوه ها» نیم‌فاصله می‌شود و نشانه‌های بی‌کار آخر عبارت می‌افتد. */
const tidy = (s) =>
  s
    .replace(/…\.?|\.{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/(^|[ [(])(ن?می) (?=[آ-ی])/g, '$1$2\u200c')
    .replace(/([آ-ی]) (ها|های|هایی|هایم|هایت|هایش|هایمان|هایتان|هایشان)(?=$|[^آ-ی\u200c])/g, '$1\u200c$2')
    .replace(/([آ-ی]) (تر|ترین)(?=$|[^آ-ی\u200c])/g, '$1\u200c$2')
    .replace(/([آ-ی]ه) (ای|ام|اند|اید|ایم|اش)(?=$|[^آ-ی\u200c])/g, '$1\u200c$2')
    .trim()
    .replace(/[\s،؛:.]+$/, '')

const [from, to = from] = (process.argv[2] ?? '1-114').split('-').map(Number)
const map = (await lines('map.txt')).map((l) => /^(\d+):(\d+) (\S+) (.+)$/.exec(l).slice(1))
if (map.length !== AYAHS) throw new Error('map.txt کامل نیست')

const files = (await readdir(DIR)).filter((f) => f.endsWith('.txt') && !OWN.includes(f))
if (files.length !== 1) {
  console.error(`باید یک فایل متن ترجمه در scripts/ansarian باشد؛ الان ${files.length} تا هست.`)
  process.exit(1)
}
const raw = await lines(files[0])
const numbered = raw.map((l) => /^(\d+)[|:](\d+)[|\s]+(.+)$/.exec(l)).filter(Boolean)
const text = new Map()
if (numbered.length >= AYAHS) for (const [, s, a, t] of numbered) text.set(`${s}:${a}`, t)
else raw.filter((l) => !l.startsWith('#')).slice(0, AYAHS).forEach((t, i) => text.set(`${map[i][0]}:${map[i][1]}`, t))
if (text.size !== AYAHS) throw new Error(`در ${files[0]} به‌جای ${AYAHS} آیه، ${text.size} آیه خوانده شد`)

const fixes = new Map()
for (const l of await lines('fixes.txt')) {
  const [, at, n, good] = /^(\S+) (\d+) (.+)$/.exec(l)
  fixes.set(`${at} ${n}`, good.split('|').map((x) => x.trim()))
}

const out = new Map()
const changed = []
for (const [s, a, hash, rest] of map) {
  if (+s < from || +s > to) continue
  const at = `${s}:${a}`
  const tokens = text.get(at).trim().split(/\s+/)
  if (mark(tokens) !== hash) {
    changed.push(at)
    continue
  }
  const word = (n, part) => {
    const good = fixes.get(`${at} ${n}`)
    if (!good) return tokens[n - 1]
    return part ? good[part - 1] : good.join(' ')
  }
  const units = rest.split(' / ').map((u) => {
    const [ar, nums] = u.split('=')
    const words = nums.split(' ').flatMap((r) => {
      if (r.includes('.')) return [word(...r.split('.').map(Number))]
      const [x, y = x] = r.split('-').map(Number)
      return Array.from({ length: y - x + 1 }, (_, k) => word(x + k))
    })
    return `${ar}=${tidy(words.join(' '))}`
  })
  if (!out.has(s)) out.set(s, [])
  out.get(s).push(`${at} ${units.join(' / ')}`)
}
if (changed.length) {
  console.error(`متن این ${changed.length} آیه با متنی که وصل‌ها از رویش ساخته شده فرق دارد:\n${changed.join(' ')}`)
  process.exit(1)
}
await mkdir(new URL('glosses/', import.meta.url), { recursive: true })
for (const [s, list] of out) await writeFile(new URL(`glosses/${s}.txt`, import.meta.url), list.join('\n') + '\n')
console.log(`${out.size} سوره از ترجمهٔ انصاریان نوشته شد`)
// و همان‌جا در src/data می‌نشیند. جای نقطه‌های توضیح به تقسیم عبارت‌ها بسته است؛ پس آن هم از نو ساخته می‌شود.
const run = (name) =>
  spawnSync('node', [fileURLToPath(new URL(name, import.meta.url))], { stdio: 'inherit' }).status ?? 1
process.exitCode = run('glosses.mjs') || run('explain.mjs')
