import { useRef, useState } from 'react'
import { applyTextSize, currentTextSize, textSizes } from './textSize'
import { applyTheme, currentTheme, themes } from './themes'
import { setTouchSound, touchSoundOn } from './touchSound'

/** دکمهٔ کوچک گوشهٔ صفحهٔ اول که انتخاب رنگ صفحه، اندازهٔ نوشته و صدای لمس را باز می‌کند. */
export function ThemeMenu() {
  const [theme, setTheme] = useState(currentTheme)
  const [size, setSize] = useState(currentTextSize)
  const [sound, setSound] = useState(touchSoundOn)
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
        aria-label="رنگ، اندازهٔ نوشته و صدای لمس"
        title="رنگ، اندازهٔ نوشته و صدای لمس"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {/* تختهٔ رنگ: با نیم‌دایرهٔ «روشن/تیره» اشتباه نمی‌شود، چون این‌جا سه رنگ هست. */}
          <path d="M12 3.5a8.5 8.5 0 1 0 0 17c1 0 1.6-.7 1.6-1.5 0-.5-.2-.8-.4-1.1-.3-.3-.4-.6-.4-1 0-.8.7-1.5 1.5-1.5h1.9a4.3 4.3 0 0 0 4.3-4.3C20.5 6.9 16.7 3.5 12 3.5Z" />
          <circle cx="7.6" cy="12.6" r="1.1" />
          <circle cx="9.4" cy="8.4" r="1.1" />
          <circle cx="13.6" cy="7" r="1.1" />
          <circle cx="17" cy="10" r="1.1" />
        </svg>
      </button>
      {open && (
        <>
          {/* لمس بیرون منو فقط آن را می‌بندد و سوره‌ای باز نمی‌کند. */}
          <div className="theme-backdrop" onClick={close} />
          <div className="themes">
            <div role="radiogroup" aria-label="رنگ صفحه">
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
            {/* منو باز می‌ماند تا اندازه‌ها با هم مقایسه شوند؛ صفحهٔ پشتش همان لحظه عوض می‌شود. */}
            <div className="text-sizes" role="radiogroup" aria-label="اندازهٔ نوشته">
              {textSizes.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  role="radio"
                  aria-checked={size === s.id}
                  aria-label={s.name}
                  title={s.name}
                  onClick={() => {
                    applyTextSize(s.id)
                    setSize(s.id)
                  }}
                >
                  الف
                </button>
              ))}
            </div>
            <button type="button" role="switch" aria-checked={sound} className="theme touch-sound"
              onClick={() => {
                setTouchSound(!sound)
                setSound(!sound)
              }}
            >
              صدای لمس
              <span className="switch" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  )
}
