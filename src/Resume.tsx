import { useRef, useState } from 'react'
import { lastPlaces } from './lastRead'
import { fa, loadSurah, mushafPage, surahs } from './quran'

const LABELS = ['ادامهٔ خواندن', 'جای قبلی', 'قبل‌تر از آن']

/** سه جای آخرِ خوانده‌شده، زیر جستجو؛ با کشیدن به راست جای قبل‌تر می‌آید و با لمس همان آیه باز می‌شود. */
export function Resume({ onOpen }: { onOpen: (surah: number, ayah: number) => void }) {
  const [places] = useState(lastPlaces)
  const [shown, setShown] = useState(0)
  const rail = useRef<HTMLDivElement>(null)
  if (!places.length) return null

  // فاصلهٔ شروع دو کارت پشت سر هم؛ در راست‌به‌چپ scrollLeft منفی است.
  const step = () => {
    const [a, b] = rail.current!.children as unknown as HTMLElement[]
    return b ? a.offsetLeft - b.offsetLeft : 1
  }
  const show = (i: number) => {
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    rail.current!.scrollTo({ left: -i * step(), behavior: still ? 'instant' : 'smooth' })
  }

  return (
    <section className="resumes" aria-label="آخرین جاهای خوانده‌شده">
      <div className="resume-rail" ref={rail}
        onScroll={(e) => setShown(Math.round(Math.abs(e.currentTarget.scrollLeft) / step()))}>
        {places.map(({ surah, ayah }, i) => (
          <button
            key={`${surah}:${ayah}`}
            type="button"
            className="resume"
            onPointerDown={() => loadSurah(surah).catch(() => {})}
            onClick={() => onOpen(surah, ayah)}
          >
            <svg className="resume-mark" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M7 4.5h10v15l-5-4-5 4z" />
            </svg>
            <span className="resume-label">{LABELS[i]}</span>
            <span className="resume-where">
              <span className="resume-name" lang="ar">
                {surahs[surah - 1].name}
              </span>
              <span className="resume-ayah">آیهٔ {fa(ayah)} ص {fa(mushafPage(surah, ayah))}</span>
            </span>
            {/* پیکان رو به جلوِ خواندن: در راست‌به‌چپ، چپ */}
            <svg className="resume-go" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m14 6.5-5.5 5.5 5.5 5.5" />
            </svg>
          </button>
        ))}
      </div>
      {places.length > 1 && (
        <div className="resume-dots">
          {places.map((p, i) => (
            <button key={`${p.surah}:${p.ayah}`} type="button" aria-label={LABELS[i]}
              aria-current={i === shown || undefined} onClick={() => show(i)} />
          ))}
        </div>
      )}
    </section>
  )
}
