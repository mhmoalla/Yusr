import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { fa } from './quran'
import { latinDigits } from './search'

/**
 * نام سوره و شمارهٔ آیه در بالای صفحه؛ با لمسش کادری باز می‌شود که شمارهٔ آیه را می‌گیرد و به آن می‌رود.
 * نشان کردن آیه هم همین‌جاست تا دکمه‌ای به صفحهٔ آیه اضافه نشود.
 */
export function GoTo(props: {
  count: number
  hidden: boolean
  /** آیه‌های این صفحه */
  from: number
  to: number
  /** آیه‌های نشان‌شدهٔ این سوره */
  marked?: number[]
  onMark: (ayah: number) => void
  onGo: (ayah: number) => void
  children: ReactNode
}) {
  const { count, hidden, from, to, marked, onMark, onGo, children } = props
  const [text, setText] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const ayah = Number(text)
  const ok = ayah >= 1 && ayah <= count
  const isMarked = (n: number) => !!marked?.includes(n)
  // کادر بسته می‌شود تا رنگی شدن شمارهٔ آیه دیده شود.
  const mark = (n: number) => {
    dialog.current!.close()
    onMark(n)
  }

  return (
    <>
      <button
        type="button"
        className="where-button"
        aria-haspopup="dialog"
        title="رفتن به آیهٔ دیگر یا نشان کردن آیه"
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
        aria-label="رفتن به آیه یا نشان کردن آن"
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
        {/* فوکوس از جای شماره نمی‌رود تا صفحه‌کلید وسط لمس بسته نشود و لمس هدر نرود. */}
        <div className="goto-mark" onMouseDown={(e) => e.preventDefault()}>
          {from === to ? (
            <button type="button" className="goto-mark-one" aria-pressed={isMarked(from)} onClick={() => mark(from)}>
              <MarkIcon />
              {isMarked(from) ? 'برداشتن نشان این آیه' : 'نشان کردن این آیه'}
            </button>
          ) : (
            <>
              <p id="goto-mark-label">
                <MarkIcon />
                نشان کردن آیهٔ
              </p>
              <div role="group" aria-labelledby="goto-mark-label">
                {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((n) => (
                  <button key={n} type="button" aria-pressed={isMarked(n)} onClick={() => mark(n)}>
                    {fa(n)}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </dialog>
    </>
  )
}

function MarkIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M7 4.5h10v15l-5-4-5 4z" />
    </svg>
  )
}
