import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { fa, loadChart, surahs, type Chart, type ChartAyah, type ChartBranch, type ChartMark } from './quran'

/** شاخه‌هایی که خواننده باز گذاشته بود؛ با «بازگشت به نمودار» همان‌طور می‌آید. */
let left: { id: string; open: string[] } | undefined

const countAyahs = (b: ChartBranch): number => b.ayahs?.length ?? b.branches!.reduce((sum, x) => sum + countAyahs(x), 0)
const everyAyah = (b: ChartBranch): ChartAyah[] => b.ayahs ?? b.branches!.flatMap(everyAyah)

/** «0-2» ← «0» و «0-2»: خود شاخه و شاخه‌هایی که در آن‌هاست */
const withParents = (path: string) => path.split('-').map((_, i, all) => all.slice(0, i + 1).join('-'))

/** «نمودار صبر ‹»، یا اگر خواننده از همان نمودار آمده، «بازگشت به نمودار صبر» */
export function ChartLinks(props: { marks: ChartMark[]; from?: ChartMark; onOpen: (mark: ChartMark) => void }) {
  const { marks, from, onOpen } = props
  return marks.map((mark) => (
    <button
      key={mark.id}
      type="button"
      className="related-link chart-link"
      tabIndex={-1}
      // اگر فوکوس از کلمه برود، توضیح بسته می‌شود و لمس به دکمه نمی‌رسد.
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => {
        if (from?.id !== mark.id) left = undefined
        onOpen(mark)
      }}
    >
      {from?.id === mark.id ? 'بازگشت به نمودار' : 'نمودار'} {mark.title}
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
        <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    </button>
  ))
}

/**
 * نمودار یک موضوع: شاخه‌ها با لمس باز و بسته می‌شوند و لمس هر آیه به همان آیه می‌رود.
 * فقط شاخهٔ همین آیه باز می‌آید تا اول کار شلوغ نباشد.
 */
export function ChartTree(props: {
  mark: ChartMark
  /** آیه‌ای که خواننده از آن آمده است */
  at: [surah: number, ayah: number]
  onOpen: (surah: number, ayah: number, word: number, mark: ChartMark) => void
  onClose: () => void
}) {
  const { mark, at, onOpen, onClose } = props
  const dialog = useRef<HTMLDialogElement>(null)
  const [chart, setChart] = useState<Chart>()
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(
    () => new Set([...withParents(mark.path), ...(left?.id === mark.id ? left.open : [])]),
  )

  const load = useCallback(() => {
    setFailed(false)
    loadChart(mark.id).then(setChart, () => setFailed(true))
  }, [mark.id])
  useEffect(load, [load])
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    // خود نمودار فوکوس می‌گیرد، نه دکمه، تا دور دکمه خط نیفتد.
    el.focus()
    return () => el.close()
  }, [])
  useLayoutEffect(() => {
    if (chart) dialog.current!.querySelector('[aria-current]')?.scrollIntoView({ block: 'center' })
  }, [chart])

  const toggle = (path: string) =>
    setOpen((all) => {
      const next = new Set(all)
      if (!next.delete(path)) next.add(path)
      return next
    })

  const branch = (b: ChartBranch, path: string) => {
    const isOpen = open.has(path)
    const here = withParents(mark.path).includes(path)
    return (
      <li key={path}>
        <button type="button" className={here ? 'chart-branch here' : 'chart-branch'} aria-expanded={isOpen} onClick={() => toggle(path)}>
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
          <span>{b.title}</span>
          <small>{fa(countAyahs(b))} آیه</small>
        </button>
        {isOpen && (
          <ul>
            {b.branches?.map((x, i) => branch(x, `${path}-${i}`))}
            {b.ayahs?.map((a) => ayah(a, path, b.title))}
          </ul>
        )}
      </li>
    )
  }
  const ayah = ([surah, n, word, text, who]: ChartAyah, path: string, title: string) => {
    const current = path === mark.path && surah === at[0] && n === at[1]
    return (
      <li key={`${surah}-${n}-${word}`}>
        <button
          type="button"
          className="chart-ayah"
          aria-current={current || undefined}
          onClick={() => {
            if (current) return onClose()
            left = { id: mark.id, open: [...open] }
            onOpen(surah, n, word, { ...mark, path, branch: title })
          }}
        >
          <b>
            {who && `${who} · `}
            {surahs[surah - 1].name}، {fa(n)}
            {current && <small> · همین آیه</small>}
          </b>
          {text}
        </button>
      </li>
    )
  }

  const total = chart && new Set(chart.branches.flatMap(everyAyah).map(([s, n]) => `${s}:${n}`)).size
  return (
    <dialog
      className="chart"
      ref={dialog}
      tabIndex={-1}
      aria-label={`نمودار ${mark.title}`}
      onCancel={onClose}
      // کلیدهای صفحهٔ آیه این‌جا نباید ورق بزنند.
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div>
        <header className="chart-head">
          <button type="button" className="back" aria-label="بازگشت به آیه" onClick={onClose}>
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
              <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          <h2>{mark.title}</h2>
          {total && <p>{fa(chart.branches.length)} شاخه، {fa(total)} آیه</p>}
        </header>
        {failed && (
          <div className="about-failed" role="alert">
            <p>نمودار بار نشد. اینترنت را بررسی کن.</p>
            <button type="button" onClick={load}>دوباره</button>
          </div>
        )}
        {chart && (
          <>
            <ul>{chart.branches.map((b, i) => branch(b, String(i)))}</ul>
            <p className="chart-foot">شاخه‌بندی بر پایهٔ المیزان و نمونه است. برخی آیه‌های این موضوع نیامده.</p>
          </>
        )}
      </div>
    </dialog>
  )
}
