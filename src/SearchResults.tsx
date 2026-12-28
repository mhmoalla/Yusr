import { useEffect, useMemo, useState } from 'react'
import { fa, surahs } from './quran'
type Search = Pick<typeof import('./contentSearch'), 'findContent' | 'findTopics'>
let cached: Search | undefined

export function SearchResults({ query, hasSurah, onOpen, onAbout }: {
  query: string
  hasSurah: boolean
  onOpen: (surah: number, ayah: number) => void
  onAbout: (surah: number, question: number) => void
}) {
  const [search, setSearch] = useState(() => cached)
  const [failed, setFailed] = useState(false)
  const [limit, setLimit] = useState(12)
  useEffect(() => {
    if (search) return
    const timer = setTimeout(() => {
      import('./contentSearch').then((loaded) => {
        cached = loaded
        setSearch(loaded)
      }, () => setFailed(true))
    }, 250)
    return () => clearTimeout(timer)
  }, [search])
  const found = useMemo(() => {
    if (!search) return
    const topics = search.findTopics(query)
    // آیه‌ای که زیر موضوع آمده، پایین‌تر تکرار نمی‌شود.
    const shown = new Set(topics.flatMap(({ ayahs }) => ayahs.map(({ surah, n }) => surah + ':' + n)))
    return { topics, results: search.findContent(query).filter(({ surah, n, kind }) => kind !== 'verse' || !shown.has(surah + ':' + n)) }
  }, [search, query])
  if (!found) return <p role="status" className="search-status">{failed ? 'جست‌وجوی متن در دسترس نیست.' : 'در حال جست‌وجو…'}</p>
  const { topics, results } = found
  if (!results.length && !topics.length) return hasSurah ? null : <p className="search-status" role="status">چیزی پیدا نشد. عبارت کوتاه‌تری بنویس.</p>
  return (
    <section className="matches">
      {topics.map(({ title, ayahs }) => (
        <div key={title}>
          <h2 role="status">{title} · {fa(ayahs.length)} آیه</h2>
          {ayahs.map(({ surah, n, preview }) => (
            <button key={surah + ':' + n} onClick={() => onOpen(surah, n)}>
              <small>{surahs[surah - 1].name} · آیهٔ {fa(n)}</small>
              <span lang="fa">{preview}</span>
            </button>
          ))}
        </div>
      ))}
      {results.length > 0 && <h2 role="status">{topics.length ? 'نتیجه‌های دیگر' : 'در آیه‌ها، موضوع‌ها و پرسش‌ها'} · {fa(results.length)}</h2>}
      {results.slice(0, limit).map(({ surah, n, kind, preview, arabic }) => (
        <button key={surah + kind + n} onClick={() => kind === 'question' ? onAbout(surah, n) : onOpen(surah, n)}>
          <small>{surahs[surah - 1].name} · {kind === 'question' ? 'پرسش و پاسخ' : (kind === 'topic' ? 'از آیهٔ ' : 'آیهٔ ') + fa(n)}</small>
          <span lang={arabic ? 'ar' : 'fa'}>{preview}</span>
        </button>
      ))}
      {results.length > limit && <button className="more-results" onClick={() => setLimit(limit + 12)}>نتیجه‌های بیشتر</button>}
    </section>
  )
}
