import { useRef, useState } from 'react'
import { currentReciter, reciters, setReciter, setTranslation, translationOn } from './voices'

/**
 * هنگام پخش، پایین صفحه نوشته است چه صدایی پخش می‌شود؛ با لمسش قاری و ترجمهٔ صوتی انتخاب می‌شود.
 * کسی که صدا گوش نمی‌دهد آن را نمی‌بیند.
 */
export function VoicePicker(props: { shown: boolean; onReciter: () => void; onTranslation: () => void }) {
  const { shown, onReciter, onTranslation } = props
  const [reciter, showReciter] = useState(currentReciter)
  const [translation, showTranslation] = useState(translationOn)
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      {shown && (
        <button
          type="button"
          className="voice-button"
          aria-haspopup="dialog"
          title="انتخاب قاری و ترجمهٔ صوتی"
          onClick={() => dialog.current!.showModal()}
        >
          {reciter.name}، {translation ? 'با ترجمه' : 'بی ترجمه'}
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="m3 7.5 3-3 3 3" />
          </svg>
        </button>
      )}
      {/* کادر جدا از دکمه است تا اگر پخش وسط انتخاب قطع شد، بسته نشود. */}
      <dialog
        ref={dialog}
        className="voices"
        aria-label="قاری و ترجمهٔ صوتی"
        // چپ و راستِ صفحه‌کلید این‌جا نباید آیه را ورق بزند.
        onKeyDown={(e) => e.stopPropagation()}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        // مرورگر دور دکمه‌ای که کادر را باز کرده خط می‌کشد؛ روی صفحهٔ آیه نماند.
        onClose={() => (document.activeElement as HTMLElement | null)?.blur()}
      >
        <div className="voices-body">
          <button
            type="button"
            role="switch"
            aria-checked={translation}
            className="theme"
            onClick={() => {
              setTranslation(!translation)
              showTranslation(!translation)
              onTranslation()
            }}
          >
            ترجمهٔ صوتی
            <span className="switch" aria-hidden="true" />
          </button>
          {/* کادر باز می‌ماند تا صداها با هم مقایسه شوند. */}
          <div className="voices-list" role="radiogroup" aria-label="قاری">
            {reciters.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={r === reciter}
                className="theme"
                onClick={() => {
                  if (r === reciter) return
                  setReciter(r)
                  showReciter(r)
                  onReciter()
                }}
              >
                {r.name}
                {r === reciter && (
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="m6 12.5 4 4 8-9" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      </dialog>
    </>
  )
}
