import { useLayoutEffect } from 'react'
import { changes } from './changes'
import { markChangesSeen } from './changesSeen'
import type { GuideTopic } from './Guide'
import './guide.css'

const day = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

export function ChangeLog({ onHelp, onClose }: { onHelp: (topic: GuideTopic) => void; onClose: () => void }) {
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    markChangesSeen()
  }, [])
  return (
    <main className="guide">
      <header>
        <button type="button" onClick={onClose} aria-label="بازگشت به فهرست">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <h1>آخرین تغییرات</h1>
      </header>
      {changes.map(({ date, items }) => (
        <section key={date} className="changes">
          <h2><time dateTime={date}>{day.format(new Date(date))}</time></h2>
          <ul>
            {items.map(({ text, help }) => (
              <li key={text}>
                {help ? (
                  <a href={`#/help/${help}`} onClick={(e) => { e.preventDefault(); onHelp(help) }}>
                    {text}{' '}
                    <span>
                      راهنما
                      {/* نویسهٔ «‹» در متن راست‌به‌چپ برعکس دیده می‌شود؛ پس پیکان تصویر است. */}
                      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                        <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                      </svg>
                    </span>
                  </a>
                ) : text}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  )
}
