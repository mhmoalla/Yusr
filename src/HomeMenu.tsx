import { useRef, useState } from 'react'

/** منوی گوشهٔ بالا سمت راست صفحهٔ اول: آیه‌های نشان‌شده، راهنما و آخرین تغییرات. */
export function HomeMenu({ onMarks, onGuide, onChanges }: { onMarks: () => void; onGuide: () => void; onChanges: () => void }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  const close = () => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }

  return (
    <div className="theme-menu home-menu" onKeyDown={(e) => open && e.key === 'Escape' && close()}>
      <button ref={button} type="button" className="theme-button" aria-label="منو" title="منو"
        aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      {open && (
        <>
          <div className="theme-backdrop" onClick={close} />
          <nav className="themes" aria-label="منو">
            <button type="button" className="theme" onClick={onMarks}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M7 4.5h10v15l-5-4-5 4z" />
              </svg>
              نشان‌شده
            </button>
            <button type="button" className="theme" onClick={onGuide}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" />
                <path d="M9.5 9.3a2.6 2.6 0 1 1 3.9 2.3Q12 12.3 12 13.6M12 16.6v.1" />
              </svg>
              راهنما
            </button>
            <button type="button" className="theme" onClick={onChanges}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" />
                <path d="M12 7.5V12l3 2" />
              </svg>
              آخرین تغییرات
            </button>
          </nav>
        </>
      )}
    </div>
  )
}
