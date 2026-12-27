import { useSyncExternalStore } from 'react'

/** رویداد کروم و اج؛ هنوز در تعریف‌های TypeScript نیست. */
interface InstallEvent extends Event {
  prompt(): Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const CLOSED = 'install-closed'
const INSTALLED = 'install-done'

const saved = (key: string) => {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}
const save = (key: string) => {
  try {
    localStorage.setItem(key, '1')
  } catch {
    // حالت خصوصی مرورگر: دفعهٔ بعد دوباره پیشنهاد می‌شود
  }
}

// مرورگر این رویداد را یک بار و شاید پیش از آمدن فهرست می‌فرستد؛ پس بیرون از کامپوننت نگه داشته می‌شود.
// در برنامهٔ نصب‌شده و در لینک بی‌https اصلاً فرستاده نمی‌شود.
// 'installing' یعنی کاربر نصب را پذیرفته و هنوز تمام نشده؛ 'installed' یعنی همین حالا تمام شد و باید خبرش داده شود.
let ready: InstallEvent | 'installing' | 'installed' | null = null
/** پیشنهاد صفحهٔ اول بسته است؛ گزینهٔ منو (HomeMenu.tsx) دوباره بازش می‌کند. */
let closed = saved(CLOSED)
/** راه دستی زیر گزینه باز است. */
let help = false

const listeners = new Set<() => void>()
let version = 0
const changed = () => {
  version++
  listeners.forEach((listener) => listener())
}
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
const setReady = (e: typeof ready) => {
  ready = e
  changed()
}
addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault()
  setReady(e as InstallEvent)
})
addEventListener('appinstalled', () => {
  save(INSTALLED)
  setReady('installed')
})


// آیپد خودش را مک معرفی می‌کند.
const agent = navigator.userAgent
const apple = /iPhone|iPad/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1)
const android = /Android/.test(agent)
const phone = apple || android
// لینکی که داخل تلگرام، اینستاگرام و مانند آن باز شود، آن‌جا نصب نمی‌شود.
const inApp = android ? /; wv\)/.test(agent) : apple && !/Safari\//.test(agent)
const standalone =
  (navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: standalone)').matches

/**
 * آیفون، فایرفاکس و مرورگر داخل برنامه‌ها رویداد نصب ندارند و کروم هم گاهی آن را نمی‌فرستد؛
 * آن‌جا گزینه می‌ماند و راهش را می‌گوید. اگر قبلاً از همین مرورگر نصب شده باشد، نه.
 */
const byHand = () => phone && !standalone && !saved(INSTALLED)

const canInstall = () => (ready ? typeof ready === 'object' : byHand())
/** برای منوی صفحهٔ اول: پیشنهاد را که ببندند، نصب از آن‌جا در دسترس می‌ماند. */
export const useCanInstall = () => useSyncExternalStore(subscribe, canInstall)
export const installLabel = phone ? 'نصب روی گوشی' : 'نصب روی کامپیوتر'

/** اگر مرورگر پنجرهٔ نصب دارد همان را می‌آورد؛ وگرنه راه دستی را زیر گزینه نشان می‌دهد. */
export function install() {
  if (typeof ready !== 'object' || !ready) {
    closed = false
    help = true
    return changed()
  }
  // هر رویداد فقط یک بار به کار می‌آید؛ اگر کاربر نپذیرد، در گوشی راه دستی می‌ماند.
  const event = ready
  const cancel = () => ready === 'installing' && setReady(null)
  setReady('installing')
  event.prompt().then(({ outcome }) => outcome === 'accepted' || cancel(), cancel)
}

function HowTo() {
  if (inApp)
    return (
      <p>
        این‌جا نصب نمی‌شود. از منوی همین صفحه، آن را در {apple ? 'سافاری' : 'کروم'} باز کن و بعد دوباره «نصب روی گوشی» را بزن.
      </p>
    )
  // سافاری داخل بعضی برنامه‌ها خودش را از سافاری اصلی جدا نشان نمی‌دهد، ولی این گزینه را ندارد؛ جملهٔ آخر برای آن است.
  if (apple)
    return (
      <>
        <ol>
          <li>
            دکمهٔ اشتراک‌گذاری{' '}
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 15V3.5M8 7l4-3.5L16 7M8.5 10.5H6v10h12v-10h-2.5" />
            </svg>{' '}
            را بزن. اگر نبود، اول <bdi>⋯</bdi> و بعد <bdi>Share</bdi> را بزن.
          </li>
          <li>
            فهرست را بالا بکش و <bdi>Add to Home Screen</bdi> را بزن.
          </li>
          <li>
            <bdi>Add</bdi> را بزن.
          </li>
        </ol>
        <p>اگر این گزینه نبود، صفحه را در سافاری باز کن.</p>
      </>
    )
  return (
    <p>
      منوی مرورگر را باز کن و «افزودن به صفحهٔ اصلی» یا <bdi>Add to Home screen</bdi> را انتخاب کن.
    </p>
  )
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
 * یک ردیف در صفحهٔ اول که نصب برنامه را پیشنهاد می‌دهد؛ اگر کاربر ببنددش، دیگر خودش نمی‌آید و فقط در منو می‌ماند.
 * نصب که تمام شد، همین‌جا خبرش می‌آید. آیفون پایان نصب را به صفحه نمی‌گوید.
 */
export function InstallOffer() {
  useSyncExternalStore(subscribe, () => version)
  if (ready === 'installed')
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
  if (closed || !canInstall()) return null

  const helping = help && !ready
  const toggle = () => {
    if (!helping) return install()
    help = false
    changed()
  }
  const close = () => {
    closed = true
    help = false
    save(CLOSED)
    changed()
  }

  return (
    <div className="install">
      <button type="button" className="install-button" aria-expanded={ready ? undefined : helping} onClick={toggle}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" />
        </svg>
        <span>{installLabel}</span>
      </button>
      <CloseButton label="بستن پیشنهاد نصب" onClick={close} />
      {helping && (
        <div className="install-help" role="status">
          <HowTo />
        </div>
      )}
    </div>
  )
}
