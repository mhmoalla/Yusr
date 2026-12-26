import { useEffect, useMemo, useState } from 'react'
import { fa, surahs } from './quran'
type Search = typeof import('./contentSearch').findContent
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
      import('./contentSearch').then(({ findContent }) => {
        cached = findContent
        setSearch(() => findContent)
      }, () => setFailed(true))
    }, 250)
    return () => clearTimeout(timer)
  }, [search])
  const results = useMemo(() => search?.(query), [search, query])
  if (!results) return <p role="status" className="search-status">{failed ? 'جست‌وجوی متن در دسترس نیست.' : 'در حال جست‌وجو…'}</p>
  if (!results.length) return hasSurah ? null : <p className="search-status" role="status">چیزی پیدا نشد. عبارت کوتاه‌تری بنویس.</p>
  return (
    <section className="matches">
      <h2 role="status">در آیه‌ها، موضوع‌ها و پرسش‌ها · {fa(results.length)}</h2>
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
