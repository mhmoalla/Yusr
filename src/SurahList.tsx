import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Arch } from './Arch'
import { lastRead } from './lastRead'
import { fa, loadQuranFont, loadSurah, surahs } from './quran'
import { searchSurahs } from './search'
import { ThemeMenu } from './ThemeMenu'
import { syncBrowserBar } from './themes'

// بعد از برگشتن از یک سوره، فهرست همان‌جایی است که بود.
let lastScroll = 0
let lastQuery = ''

export function SurahList({ onOpen }: { onOpen: (surah: number, ayah?: number) => void }) {
  const [query, setQuery] = useState(lastQuery)
  const input = useRef<HTMLInputElement>(null)
  const found = searchSurahs(query)
  const [last] = useState(lastRead)

  const open = (surah: number, ayah?: number) => {
    lastScroll = scrollY
    lastQuery = query
    onOpen(surah, ayah)
  }

  useLayoutEffect(() => {
    scrollTo(0, lastScroll)
  }, [])
  useEffect(() => {
    syncBrowserBar()
    // قلم از همین‌جا بار می‌شود تا بازشدن سوره بی‌مکث باشد.
    loadQuranFont().catch(() => {})
  }, [])

  return (
    <main className="home">
      <Arch />
      <header className="home-head">
        {/* قلم قرآن «ی» فارسی ندارد؛ «ي» در اول کلمه همان شکل را دارد. */}
        <h1 lang="ar">قرآن يُسر</h1>
        <ThemeMenu />
      </header>

      <form
        className="search"
        role="search"
        onSubmit={(e) => {
          // دکمهٔ جستجوی صفحه‌کلید فقط صفحه‌کلید را می‌بندد؛ نتیجه همان موقع نوشتن آمده است.
          e.preventDefault()
          input.current?.blur()
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4.5 4.5" />
        </svg>
        <input
          ref={input}
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          placeholder="جستجوی سوره"
          aria-label="جستجوی سوره"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {query && (
          <button
            type="button"
            aria-label="پاک کردن جستجو"
            onClick={() => {
              setQuery('')
              input.current?.focus()
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m7 7 10 10M17 7 7 17" />
            </svg>
          </button>
        )}
      </form>

      {last && !query && (
        <button
          type="button"
          className="resume"
          onPointerDown={() => loadSurah(last.surah).catch(() => {})}
          onClick={() => open(last.surah, last.ayah)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M7 4.5h10v15l-5-4-5 4z" />
          </svg>
          <span>ادامهٔ خواندن</span>
          <span className="resume-place">
            <span lang="ar">{surahs[last.surah - 1].name}</span> آیهٔ {fa(last.ayah)}
          </span>
        </button>
      )}

      <p className="no-surah" role="status">
        {found.length === 0 && 'سوره‌ای پیدا نشد.'}
      </p>
      <ol className="surahs">
        {found.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onPointerDown={() => loadSurah(s.id).catch(() => {})}
              onClick={() => open(s.id)}
            >
              <span className="surah-n">{fa(s.id)}</span>
              <span className="surah-name" lang="ar">
                {s.name}
              </span>
              <span className="surah-count">{fa(s.ayahs)} آیه</span>
            </button>
          </li>
        ))}
      </ol>
    </main>
  )
}
