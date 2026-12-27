import { useState, useSyncExternalStore } from 'react'

/** رویداد کروم و اج؛ هنوز در تعریف‌های TypeScript نیست. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>
}

const KEY = 'install-closed'

// مرورگر این رویداد را یک بار و شاید پیش از آمدن فهرست می‌فرستد؛ پس بیرون از کامپوننت نگه داشته می‌شود.
// در برنامهٔ نصب‌شده و در لینک بی‌https اصلاً فرستاده نمی‌شود.
// 'installed' یعنی نصب همین حالا تمام شد و باید خبرش داده شود.
let ready: InstallEvent | 'installed' | null = null
let update = () => {}
const setReady = (e: typeof ready) => {
  ready = e
  update()
}
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  setReady(e as InstallEvent)
})
addEventListener('appinstalled', () => setReady('installed'))

const subscribe = (onChange: () => void) => {
  update = onChange
  return () => {
    update = () => {}
  }
}

// آیفون و آیپد پنجرهٔ نصب ندارند؛ فقط می‌شود راهش را گفت. آیپد خودش را مک معرفی می‌کند.
const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const android = /Android/.test(navigator.userAgent)
const byHand = apple && !(navigator as { standalone?: boolean }).standalone

const wasClosed = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

function CloseButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" className="install-close" aria-label={label} onClick={onClick}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m7 7 10 10M17 7 7 17" />
      </svg>
    </button>
  )
}

/**
 * یک ردیف در صفحهٔ اول که نصب برنامه را پیشنهاد می‌دهد؛ اگر کاربر ببنددش، دیگر نمی‌آید.
 * نصب که تمام شد، همین‌جا خبرش می‌آید. آیفون پایان نصب را به صفحه نمی‌گوید.
 */
export function InstallOffer() {
  const event = useSyncExternalStore(subscribe, () => ready)
  const [closed, setClosed] = useState(wasClosed)
  const [help, setHelp] = useState(false)
  if (event === 'installed')
    return (
      <div className="install installed" role="status">
        <span className="install-button">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
          {android ? 'برنامه به صفحهٔ اول گوشی اضافه شد.' : 'برنامه نصب شد.'}
        </span>
        <CloseButton label="بستن پیام نصب" onClick={() => setReady(null)} />
      </div>
    )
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
      <CloseButton label="بستن پیشنهاد نصب" onClick={close} />
      {help && !event && (
        <p role="status">
          دکمهٔ اشتراک‌گذاری مرورگر را بزن و بعد <bdi>Add to Home Screen</bdi> را انتخاب کن.
        </p>
      )}
    </div>
  )
}
