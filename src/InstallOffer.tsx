import { useState, useSyncExternalStore } from 'react'

/** رویداد کروم و اج؛ هنوز در تعریف‌های TypeScript نیست. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>
}

const KEY = 'install-closed'

// مرورگر این رویداد را یک بار و شاید پیش از آمدن فهرست می‌فرستد؛ پس بیرون از کامپوننت نگه داشته می‌شود.
// در برنامهٔ نصب‌شده و در لینک بی‌https اصلاً فرستاده نمی‌شود.
let ready: InstallEvent | null = null
let update = () => {}
const setReady = (e: InstallEvent | null) => {
  ready = e
  update()
}
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  setReady(e as InstallEvent)
})
addEventListener('appinstalled', () => setReady(null))

const subscribe = (onChange: () => void) => {
  update = onChange
  return () => {
    update = () => {}
  }
}

// آیفون و آیپد پنجرهٔ نصب ندارند؛ فقط می‌شود راهش را گفت. آیپد خودش را مک معرفی می‌کند.
const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const byHand = apple && !(navigator as { standalone?: boolean }).standalone

const wasClosed = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

/** یک ردیف در صفحهٔ اول که نصب برنامه را پیشنهاد می‌دهد؛ اگر کاربر ببنددش، دیگر نمی‌آید. */
export function InstallOffer() {
  const event = useSyncExternalStore(subscribe, () => ready)
  const [closed, setClosed] = useState(wasClosed)
  const [help, setHelp] = useState(false)
  if (closed || !(event || byHand)) return null

  const install = () => {
    if (!event) return setHelp(!help)
    // هر رویداد فقط یک بار به کار می‌آید.
    setReady(null)
    event.prompt().catch(() => {})
  }
  const close = () => {
    setClosed(true)
    try {
      localStorage.setItem(KEY, '1')
    } catch {
      // حالت خصوصی مرورگر: دفعهٔ بعد دوباره پیشنهاد می‌شود
    }
  }

  return (
    <div className="install">
      <button type="button" className="install-button" aria-expanded={event ? undefined : help} onClick={install}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
        </svg>
        <span>نصب برنامه روی دستگاه</span>
      </button>
      <button type="button" className="install-close" aria-label="بستن پیشنهاد نصب" onClick={close}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m7 7 10 10M17 7 7 17" />
        </svg>
      </button>
      {help && !event && (
        <p role="status">
          دکمهٔ اشتراک‌گذاری مرورگر را بزن و بعد <bdi>Add to Home Screen</bdi> را انتخاب کن.
        </p>
      )}
    </div>
  )
}
