import { useRef, useState } from 'react'
import { applyTheme, currentTheme, themes } from './themes'

/** دکمهٔ کوچک گوشهٔ صفحهٔ اول که انتخاب رنگ صفحه را باز می‌کند. */
export function ThemeMenu() {
  const [theme, setTheme] = useState(currentTheme)
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)

  const close = () => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }

  return (
    <div className="theme-menu" onKeyDown={(e) => open && e.key === 'Escape' && close()}>
      <button
        ref={button}
        type="button"
        className="theme-button"
        aria-label="رنگ صفحه"
        title="رنگ صفحه"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a8 8 0 0 1 0 16Z" />
        </svg>
      </button>
      {open && (
        <>
          {/* لمس بیرون منو فقط آن را می‌بندد و سوره‌ای باز نمی‌کند. */}
          <div className="theme-backdrop" onClick={close} />
          <div className="themes" role="radiogroup" aria-label="رنگ صفحه">
            {themes.map((t) => (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={theme === t.id}
                className="theme"
                onClick={() => {
                  applyTheme(t.id)
                  setTheme(t.id)
                  close()
                }}
              >
                <span className="theme-color" style={{ background: t.bg }} />
                {t.name}
                {theme === t.id && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 12.5 4 4 8-9" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}
