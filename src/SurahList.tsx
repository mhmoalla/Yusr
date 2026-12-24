import { useEffect, useLayoutEffect, useState } from 'react'
import { fa, loadQuranFont, loadSurah, surahs } from './quran'
import { applyTheme, currentTheme, syncBrowserBar, themes } from './themes'

// بعد از برگشتن از یک سوره، فهرست همان‌جایی است که بود.
let lastScroll = 0

export function SurahList({ onOpen }: { onOpen: (surah: number) => void }) {
  const [theme, setTheme] = useState(currentTheme)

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
      <header className="home-head">
        <h1>فهم قرآن</h1>
        <div className="themes" role="radiogroup" aria-label="رنگ صفحه">
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              role="radio"
              aria-checked={theme === t.id}
              aria-label={t.name}
              title={t.name}
              className="theme"
              onClick={() => {
                applyTheme(t.id)
                setTheme(t.id)
              }}
            >
              <span style={{ background: t.bg, color: t.ink }}>آ</span>
            </button>
          ))}
        </div>
      </header>

      <ol className="surahs">
        {surahs.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onPointerDown={() => loadSurah(s.id).catch(() => {})}
              onClick={() => {
                lastScroll = scrollY
                onOpen(s.id)
              }}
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
