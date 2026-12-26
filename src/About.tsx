import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { NoteText } from './NoteText'
import { fa, juzLabel, loadAbout, loadQuranFont, loadSurah, rangeLabel, surahs, type About as AboutData } from './quran'
import { syncBrowserBar } from './themes'

/**
 * صفحهٔ «دربارهٔ سوره»: چند خط کلیات، بخش‌های سوره به ترتیب آیه، و چند پرسش که جوابشان با لمس باز می‌شود.
 * مقاله نیست؛ هر تکه‌اش کوتاه است و خواننده فقط همان را که می‌خواهد باز می‌کند.
 */
export function About(props: { surah: number; question: number; onRead: (ayah: number) => void; onClose: () => void }) {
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
  useLayoutEffect(() => {
    if (about && props.question) document.getElementById('question-' + props.question)?.scrollIntoView({ block: 'center' })
  }, [about, props.question])

  // سوره از همین‌جا بار می‌شود تا باز شدنش بی‌مکث باشد.
  const warm = () => loadSurah(surah).catch(() => {})

  // هر بخش دکمه است: سوره را از اولین آیهٔ همان بخش باز می‌کند.
  const parts = (list: AboutData['parts']) => (
    <ol className="about-parts">
      {list.map((part) => (
        <li key={part.from}>
          <button type="button" onPointerDown={warm} onClick={() => onRead(part.from)}>
            <b className="part-title">{part.title}</b>
            <span className="part-range">{rangeLabel(part)}</span>
            <span className="part-text">{part.text}</span>
          </button>
        </li>
      ))}
    </ol>
  )

  return (
    <main className="about">
      <button type="button" className="back" aria-label="برگشت" onClick={onClose}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <header className="about-head">
        <h1 lang="ar">{name}</h1>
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
          {/* مشخصات سوره در یک نگاه؛ هر ردیف یک خط */}
          <dl className="about-facts">
            <dt>محل نزول</dt>
            <dd>
              {about.place}
              {about.placeNote && <small> ({about.placeNote})</small>}
            </dd>
            <dt>تعداد آیه</dt>
            <dd>{fa(ayahs)}</dd>
            <dt>جزء</dt>
            <dd>{juzLabel(surah)}</dd>
            <dt>موضوع</dt>
            <dd>{about.topic}</dd>
            {about.names && (
              <>
                <dt>نام دیگر</dt>
                <dd>{about.names}</dd>
              </>
            )}
          </dl>

          <div className="about-intro">
            <NoteText text={about.intro} />
          </div>

          <section>
            <h2>سیر آیه‌ها</h2>
            {about.sections ? (
              // سورهٔ بلند: اول فقط فصل‌ها دیده می‌شوند تا کل سوره در یک نگاه بیاید؛ بخش‌های هر فصل با لمس باز می‌شوند.
              about.sections.map((section) => (
                <details key={section.from} className="about-qa about-section">
                  <summary>
                    <span>{section.title}</span>
                    <span className="part-range">{rangeLabel(section)}</span>
                  </summary>
                  {parts(about.parts.filter((part) => part.from >= section.from && part.to <= section.to))}
                </details>
              ))
            ) : (
              parts(about.parts)
            )}
          </section>

          {about.qa.length > 0 && (
            <section>
              <h2>چند پرسش</h2>
              {about.qa.map(([question, answer], i) => (
                <details key={question} id={`question-${i + 1}`} open={props.question === i + 1} className="about-qa">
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
