import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { fa } from './quran'
import { latinDigits } from './search'

/** نام سوره و شمارهٔ آیه در بالای صفحه؛ با لمسش کادری باز می‌شود که شمارهٔ آیه را می‌گیرد و به آن می‌رود. */
export function GoTo(props: { count: number; hidden: boolean; onGo: (ayah: number) => void; children: ReactNode }) {
  const { count, hidden, onGo, children } = props
  const [text, setText] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const ayah = Number(text)
  const ok = ayah >= 1 && ayah <= count

  return (
    <>
      <button
        type="button"
        className="where-button"
        aria-haspopup="dialog"
        title="رفتن به آیهٔ دیگر"
        disabled={hidden}
        onClick={() => {
          setText('')
          // درون همین لمس، وگرنه آیفون صفحه‌کلید را باز نمی‌کند.
          dialog.current!.showModal()
          input.current!.focus()
        }}
      >
        {children}
      </button>

      <dialog
        ref={dialog}
        className="goto"
        aria-label="رفتن به آیه"
        // چپ و راستِ صفحه‌کلید این‌جا نباید آیه را ورق بزند.
        onKeyDown={(e) => e.stopPropagation()}
        // فرم همهٔ کادر را پر می‌کند؛ پس لمس خود dialog یعنی بیرون کادر.
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
        // مرورگر دور دکمه‌ای که کادر را باز کرده خط می‌کشد؛ روی صفحهٔ آیه نماند.
        onClose={() => (document.activeElement as HTMLElement | null)?.blur()}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!ok) return
            dialog.current!.close()
            onGo(ayah)
          }}
        >
          <label htmlFor="goto-ayah">برو به آیهٔ</label>
          <input
            ref={input}
            id="goto-ayah"
            type="text"
            inputMode="numeric"
            enterKeyHint="go"
            autoComplete="off"
            placeholder={`۱ تا ${fa(count)}`}
            aria-describedby="goto-error"
            value={text && fa(ayah)}
            onChange={(e) => setText(latinDigits(e.target.value).replace(/\D/g, '').slice(0, 3))}
          />
          <button type="submit" disabled={!ok}>
            برو
          </button>
          <p id="goto-error" role="status">
            {text && !ok && `این سوره ${fa(count)} آیه دارد.`}
          </p>
        </form>
      </dialog>
    </>
  )
}
