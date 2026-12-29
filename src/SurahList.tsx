import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Arch } from './Arch'
import { HomeMenu } from './HomeMenu'
import { install, InstallOffer } from './InstallOffer'
import { fa, hasAbout, loadAbout, loadQuranFont, loadSurah } from './quran'
import { Resume } from './Resume'
import { plain, searchSurahs } from './search'
import { SearchResults } from './SearchResults'
import { ThemeMenu } from './ThemeMenu'
import { syncBrowserBar } from './themes'
import { UpdateNotice } from './UpdateNotice'
import { WeekLine } from './WeekLine'

// بعد از برگشتن از یک سوره یا به‌روز شدن خودکار (offline.ts)، فهرست همان‌جایی است که بود.
let lastScroll = Number(history.state?.scroll) || 0
let lastQuery = ''

export function SurahList(props: {
  onOpen: (surah: number, ayah?: number) => void
  onAbout: (surah: number, question?: number) => void
  onGuide: () => void
  onChanges: () => void
  onMarks: () => void
  onRanking: () => void
}) {
  const { onOpen, onAbout } = props
  const [query, setQuery] = useState(lastQuery)
  const input = useRef<HTMLInputElement>(null)
  const mark = useRef<HTMLDivElement>(null)
  const [stuck, setStuck] = useState(false)
  const { found, ayah, label, error, direct } = searchSurahs(query)
  const content = !error && !ayah && !/\d/.test(plain(query)) && plain(query).length >= 2 && !/^سوره/.test(query)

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
  useEffect(() => {
    const seen = new IntersectionObserver(([e]) => setStuck(!e.isIntersecting && e.boundingClientRect.top < 0))
    seen.observe(mark.current!)
    return () => seen.disconnect()
  }, [])

  return (
    <main className="home">
      <Arch />
      <header className="home-head">
        <HomeMenu onGuide={() => { leave(); props.onGuide() }} onChanges={() => { leave(); props.onChanges() }}
          onMarks={() => { leave(); props.onMarks() }} onRanking={() => { leave(); props.onRanking() }}
          // راه نصب زیر جست‌وجو می‌آید و وسط جست‌وجو دیده نمی‌شود.
          onInstall={() => { setQuery(''); install() }} />
        {/* قلم قرآن «ی» فارسی ندارد؛ «ي» در اول کلمه همان شکل را دارد. */}
        <h1 lang="ar">قرآن يُسر</h1>
        <ThemeMenu />
      </header>
      <p className="home-purpose">ویژهٔ قرائت روزانه و تدبر</p>

      {/* جستجو با پایین‌رفتن فهرست بالای صفحه می‌ماند؛ این نشانه می‌گوید کی چسبیده است. */}
      <div ref={mark} className="search-mark" />
      <div className="search-bar" data-stuck={stuck || undefined}>
        <form
          className="search"
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            input.current?.blur()
            if (direct && found[0]) open(found[0].id, ayah)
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
            placeholder="سوره، آیه، موضوع یا شمارهٔ صفحه"
            aria-label="جستجوی سوره، آیه، موضوع، عبارت یا شمارهٔ صفحه"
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
      </div>

      {!query && <UpdateNotice onOpen={() => { leave(); props.onChanges() }} />}
      {!query && <Resume onOpen={open} />}
      {!query && <WeekLine onOpen={() => { leave(); props.onRanking() }} />}
      {!query && <InstallOffer />}

      <p className="no-surah" role="status">
        {error || (!content && found.length === 0 && 'سوره‌ای پیدا نشد.')}
      </p>
      {label && <p className="address-label">{label}</p>}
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
                <span className="surah-count">{fa(s.ayahs)} آیه</span>
              )}
            </button>
            {/* سوره‌ای که صفحهٔ «دربارهٔ سوره» دارد، کنار تعداد آیه یک نشانهٔ ⓘ می‌گیرد. */}
            {!ayah && hasAbout(s.id) && (
              <button
                type="button"
                className="surah-about"
                title="دربارهٔ سوره"
                aria-label={`دربارهٔ سورهٔ ${s.name}`}
                onPointerDown={() => loadAbout(s.id).catch(() => {})}
                onClick={() => {
                  leave()
                  onAbout(s.id)
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="8.25" />
                  <path d="M12 11.25v4.75" />
                  <circle className="surah-about-dot" cx="12" cy="8" r="1" />
                </svg>
              </button>
            )}
          </li>
        ))}
      </ol>
      {content && <SearchResults key={query} query={query} hasSurah={!!found.length} onOpen={open}
        onAbout={(s, q) => { leave(); onAbout(s, q) }} />}
      {/* معنی عبارت‌ها و بعضی آیه‌ها عین متن ترجمه نیست، پس «بر پایهٔ» نوشته می‌شود، نه نام مترجم به‌تنهایی. */}
      {!query && (
        <footer className="home-foot">
          <p>معنی‌ها: بر پایهٔ ترجمهٔ آیت‌الله مکارم شیرازی</p>
          <p>توضیح‌ها و شأن نزول: المیزان و تفسیر نمونه</p>
        </footer>
      )}
    </main>
  )
}
