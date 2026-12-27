import { useEffect, useLayoutEffect, useState } from 'react'
import type { Place } from './lastRead'
import { placeKey, readMarkNotes, readMarks, saveMarkNotes, saveMarks } from './markedAyahs'
import { fa, loadSurah, surahs, type Surah } from './quran'
import { syncBrowserBar } from './themes'
import './guide.css'

// بعد از برگشتن از آیه، فهرست همان‌جایی است که بود.
let lastScroll = 0

const NOTE_MAX = 300

/** فهرست آیه‌های نشان‌شده؛ با لمس هر کدام همان آیه باز می‌شود. زیر هر کدام جای یک یادداشت کوتاه هست. */
export function Marks({ onOpen, onClose }: { onOpen: (surah: number, ayah: number) => void; onClose: () => void }) {
  const [marks] = useState(readMarks)
  /** نشان‌هایی که همین‌جا برداشته شده‌اند؛ ردیفشان تا بستن صفحه می‌ماند تا بشود برشان گرداند. */
  const [removed, setRemoved] = useState<Place[]>([])
  const [notes, setNotes] = useState(readMarkNotes)
  /** آیه‌ای که یادداشتش دارد نوشته می‌شود */
  const [editing, setEditing] = useState('')
  const [books, setBooks] = useState<Record<number, Surah>>({})

  useEffect(() => {
    syncBrowserBar()
    let open = true
    const ids = [...new Set(marks.map((m) => m.surah))]
    Promise.allSettled(ids.map(loadSurah)).then((results) => {
      // سوره‌ای که بار نشد، فقط نشانی‌اش می‌آید.
      if (open) setBooks(Object.fromEntries(results.flatMap((r, i) => (r.status === 'fulfilled' ? [[ids[i], r.value]] : []))))
    })
    return () => {
      open = false
    }
  }, [marks])
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [])
  // جای قبلی وقتی معلوم است که متن آیه‌ها آمده باشد.
  useLayoutEffect(() => {
    if (!lastScroll || !Object.keys(books).length) return
    scrollTo(0, lastScroll)
    lastScroll = 0
  }, [books])

  const toggle = (mark: Place) => {
    const now = removed.includes(mark) ? removed.filter((m) => m !== mark) : [...removed, mark]
    setRemoved(now)
    saveMarks(marks.filter((m) => !now.includes(m)))
  }

  // با هر حرف ذخیره می‌شود؛ دکمهٔ «ثبت» لازم نیست و با بستن ناگهانی برنامه هم چیزی گم نمی‌شود.
  const write = (key: string, text: string) => {
    const { [key]: _, ...rest } = notes
    const now = text ? { ...rest, [key]: text } : rest
    setNotes(now)
    saveMarkNotes(now)
  }

  return (
    <main className="guide">
      <header>
        <button type="button" aria-label="بازگشت به فهرست" onClick={() => { lastScroll = 0; onClose() }}>
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <h1>آیه‌های نشان‌شده</h1>
      </header>
      {!marks.length && (
        <p className="marks-empty">
          هنوز آیه‌ای را نشان نکرده‌ای. هنگام خواندن، نام سوره در بالای صفحه را بزن و «نشان کردن» را انتخاب کن.
        </p>
      )}
      <ul className="marks">
        {marks.map((mark) => {
          const { surah, ayah } = mark
          const text = books[surah]?.ayahs[ayah - 1]
          const off = removed.includes(mark)
          const key = placeKey(mark)
          const note = notes[key]
          const { name } = surahs[surah - 1]
          return (
            <li key={key} className={off ? 'off' : undefined}>
              <div className="mark-body">
              <button type="button" className="mark-open" onClick={() => { lastScroll = scrollY; onOpen(surah, ayah) }}>
                <span className="mark-where">
                  <span lang="ar">{name}</span> آیهٔ {fa(ayah)}
                </span>
                {text && <span className="mark-arabic" lang="ar">{text.words.map((w) => w[0]).join(' ')}</span>}
                {text?.meaning && <span className="mark-meaning">{text.meaning}</span>}
              </button>
              {editing === key ? (
                <textarea
                  className="mark-write"
                  autoFocus
                  rows={2}
                  maxLength={NOTE_MAX}
                  enterKeyHint="done"
                  placeholder="یادداشت برای خودت"
                  aria-label={`یادداشت ${name}، آیهٔ ${fa(ayah)}`}
                  value={note ?? ''}
                  // نوشتن از آخر متن ادامه پیدا کند، نه از اولش.
                  onFocus={(e) => e.target.setSelectionRange(e.target.value.length, e.target.value.length)}
                  onChange={(e) => write(key, e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.key !== 'Enter' && e.key !== 'Escape') || e.nativeEvent.isComposing) return
                    e.preventDefault()
                    e.currentTarget.blur()
                  }}
                  onBlur={() => {
                    write(key, (note ?? '').trim())
                    setEditing('')
                  }}
                />
              ) : (
                !off && (
                  <button type="button" className={note ? 'mark-note' : 'mark-note empty'} onClick={() => setEditing(key)}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 19 .8-3.6L16 5.2a1.7 1.7 0 0 1 2.4 0l.4.4a1.7 1.7 0 0 1 0 2.4L8.6 18.2z" /></svg>
                    <span>{note || 'یادداشت'}</span>
                  </button>
                )
              )}
              </div>
              <button type="button" className="mark-toggle" aria-pressed={!off} aria-label={`نشان ${name}، آیهٔ ${fa(ayah)}`}
                title={off ? 'برگرداندن نشان' : 'برداشتن نشان'} onClick={() => toggle(mark)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5h10v15l-5-4-5 4z" /></svg>
              </button>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
