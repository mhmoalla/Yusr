import { useRef, useState } from 'react'
import { installedLabel, installLabel, useInstallItem } from './InstallOffer'
import { hasStats } from './stats'

/** منوی گوشهٔ بالا سمت راست صفحهٔ اول: آیه‌های نشان‌شده، رتبه‌بندی، راهنما، آخرین تغییرات و نصب؛ اگر برنامه نصب است، به‌جای نصب همین را می‌گوید. */
export function HomeMenu({ onMarks, onRanking, onGuide, onChanges, onInstall }: {
  onMarks: () => void
  onRanking: () => void
  onGuide: () => void
  onChanges: () => void
  onInstall: () => void
}) {
  const item = useInstallItem()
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
            {hasStats && (
              <button type="button" className="theme" onClick={onRanking}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M4 19.5v-6h5.3v6M9.3 19.5v-13h5.4v13M14.7 19.5V11H20v8.5M3 19.5h18" />
                </svg>
                رتبه‌بندی
              </button>
            )}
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
            {item && (
              <button type="button" className="theme" onClick={() => { close(); onInstall() }}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={item === 'install' ? 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14' : 'm5 12.5 4.5 4.5L19 7.5'} />
                </svg>
                {item === 'install' ? installLabel : installedLabel}
              </button>
            )}
          </nav>
        </>
      )}
    </div>
  )
}
