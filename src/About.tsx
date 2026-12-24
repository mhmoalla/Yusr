import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { NoteText } from './NoteText'
import { fa, loadAbout, loadQuranFont, loadSurah, rangeLabel, surahs, type About as AboutData } from './quran'
import { syncBrowserBar } from './themes'

/**
 * صفحهٔ «دربارهٔ سوره»: چند خط کلیات، بخش‌های سوره به ترتیب آیه، و چند پرسش که جوابشان با لمس باز می‌شود.
 * مقاله نیست؛ هر تکه‌اش کوتاه است و خواننده فقط همان را که می‌خواهد باز می‌کند.
 */
export function About(props: { surah: number; onRead: (ayah: number) => void; onClose: () => void }) {
  const { surah, onRead, onClose } = props
  const [about, setAbout] = useState<AboutData>()
  const [failed, setFailed] = useState(false)
  const { name, ayahs } = surahs[surah - 1]

  const load = useCallback(() => {
    setFailed(false)
    loadAbout(surah).then(setAbout, () => setFailed(true))
  }, [surah])
  useEffect(load, [load])
  useEffect(() => {
    syncBrowserBar()
    loadQuranFont().catch(() => {})
  }, [])
  // فهرست معمولاً وسط راه است؛ این صفحه از بالا شروع می‌شود.
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [])

  // سوره از همین‌جا بار می‌شود تا باز شدنش بی‌مکث باشد.
  const warm = () => loadSurah(surah).catch(() => {})

  return (
    <main className="about">
      <button type="button" className="back" aria-label="برگشت" onClick={onClose}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <header className="about-head">
        <h1 lang="ar">{name}</h1>
        <p>{fa(ayahs)} آیه</p>
      </header>

      {failed && (
        <div className="about-failed" role="alert">
          <p>بار نشد. اینترنت را بررسی کن.</p>
          <button type="button" onClick={load}>
            دوباره
          </button>
        </div>
      )}

      {about && (
        <>
          <div className="about-intro">
            <NoteText text={about.intro} />
          </div>

          <section>
            <h2>سیر آیه‌ها</h2>
            <ol className="about-parts">
              {about.parts.map((part) => (
                <li key={part.from}>
                  <button type="button" onPointerDown={warm} onClick={() => onRead(part.from)}>
                    <b className="part-title">{part.title}</b>
                    <span className="part-range">{rangeLabel(part)}</span>
                    <span className="part-text">{part.text}</span>
                  </button>
                </li>
              ))}
            </ol>
          </section>

          {about.qa.length > 0 && (
            <section>
              <h2>چند پرسش</h2>
              {about.qa.map(([question, answer]) => (
                <details key={question} className="about-qa">
                  <summary>{question}</summary>
                  <div>
                    <NoteText text={answer} />
                  </div>
                </details>
              ))}
            </section>
          )}

          <button type="button" className="about-read" onPointerDown={warm} onClick={() => onRead(1)}>
            خواندن سوره
          </button>
        </>
      )}
    </main>
  )
}
