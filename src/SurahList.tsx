import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Arch } from './Arch'
import { InstallOffer } from './InstallOffer'
import { lastRead } from './lastRead'
import { fa, hasAbout, loadAbout, loadQuranFont, loadSurah, surahs } from './quran'
import { searchSurahs } from './search'
import { ThemeMenu } from './ThemeMenu'
import { syncBrowserBar } from './themes'

// بعد از برگشتن از یک سوره، فهرست همان‌جایی است که بود.
let lastScroll = 0
let lastQuery = ''

export function SurahList(props: { onOpen: (surah: number, ayah?: number) => void; onAbout: (surah: number) => void }) {
  const { onOpen, onAbout } = props
  const [query, setQuery] = useState(lastQuery)
  const input = useRef<HTMLInputElement>(null)
  const { found, ayah, missing } = searchSurahs(query)
  const [last] = useState(lastRead)

  const leave = () => {
    lastScroll = scrollY
    lastQuery = query
  }
  const open = (surah: number, ayah?: number) => {
    leave()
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
          placeholder="نام سوره، یا «بقره ۲۵۵»"
          aria-label="جستجوی سوره یا آیه"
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

      {!query && <InstallOffer />}

      <p className="no-surah" role="status">
        {found.length === 0 && 'سوره‌ای پیدا نشد.'}
        {missing !== undefined && `این سوره آیهٔ ${fa(missing)} ندارد.`}
      </p>
      <ol className="surahs">
        {found.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              onPointerDown={() => loadSurah(s.id).catch(() => {})}
              onClick={() => open(s.id, ayah)}
            >
              <span className="surah-n">{fa(s.id)}</span>
              <span className="surah-name" lang="ar">
                {s.name}
              </span>
              {ayah ? (
                <span className="surah-ayah">آیهٔ {fa(ayah)}</span>
              ) : (
                !hasAbout(s.id) && <span className="surah-count">{fa(s.ayahs)} آیه</span>
              )}
            </button>
            {/* سوره‌ای که صفحهٔ «دربارهٔ سوره» دارد: تعداد آیه خودش دکمهٔ آن صفحه است. */}
            {!ayah && hasAbout(s.id) && (
              <button
                type="button"
                className="surah-about"
                aria-label={`دربارهٔ سورهٔ ${s.name}، ${fa(s.ayahs)} آیه`}
                onPointerDown={() => loadAbout(s.id).catch(() => {})}
                onClick={() => {
                  leave()
                  onAbout(s.id)
                }}
              >
                <span>{fa(s.ayahs)} آیه</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 11v5.5M12 7.6v.2" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ol>
    </main>
  )
}
