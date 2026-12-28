import { readMarkNotes, readMarks } from './markedAyahs'

/**
 * لینکی که در تلگرام، ایتا، اینستاگرام و مانند آن زده شود، در مرورگر داخل همان برنامه باز می‌شود و آن‌جا نصب ممکن نیست.
 * خود لینک نمی‌تواند این را عوض کند؛ ولی صفحه همین که باز شد، خودش را به مرورگر اصلی گوشی می‌فرستد.
 */

// آیپد خودش را مک معرفی می‌کند.
const agent = navigator.userAgent
export const apple = /iPhone|iPad/.test(agent) || (/Mac/.test(agent) && navigator.maxTouchPoints > 1)
export const android = /Android/.test(agent)
export const standalone =
  !!(navigator as { standalone?: boolean }).standalone || matchMedia('(display-mode: standalone)').matches

// تلگرام در navigator.userAgent خودش را کروم یا سافاری معرفی می‌کند؛ از چیزی که به صفحه اضافه می‌کند شناخته می‌شود.
const messenger = 'TelegramWebviewProxy' in window || 'EitaaWebviewProxy' in window
// مرورگر داخل برنامه‌ها در اندروید نه اعلان دارد نه اشتراک‌گذاری؛ کروم واقعی هر دو را دارد (فقط در https).
const bareChrome = /Chrome\//.test(agent) && isSecureContext && !('Notification' in window) && !('share' in navigator)

export const inApp =
  !standalone &&
  ((android && (messenger || bareChrome || /; wv\)/.test(agent))) || (apple && (messenger || !/Safari\//.test(agent))))

const MARK = 'outside'
const TRIED = 'outside-tried'

/** همین صفحه را در مرورگر اصلی باز می‌کند. اگر برنامه اجازه ندهد، هیچ اتفاقی نمی‌افتد و خبری هم نمی‌رسد. */
export function openOutside() {
  const { protocol, host, pathname, hash } = location
  const address = `${host}${pathname}?${MARK}${hash}`
  const link = apple
    ? `x-safari-${protocol}//${address}`
    : `intent://${address}#Intent;scheme=${protocol.slice(0, -1)};action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`
  // در قاب پنهان، تا اگر برنامه این نوع لینک را نشناسد، صفحهٔ خطا جای قرآن را نگیرد.
  const frame = document.createElement('iframe')
  frame.hidden = true
  frame.src = link
  document.body.append(frame)
  setTimeout(() => frame.remove(), 3000)
}

/** هنگام باز شدن صفحه، پیش از نمایش. */
export function leaveInApp() {
  // این صفحه را خودمان به بیرون فرستاده‌ایم؛ دوباره نه، وگرنه شاید تا ابد باز شود.
  if (new URLSearchParams(location.search).has(MARK)) {
    try {
      sessionStorage.setItem(TRIED, '1')
    } catch {
      // بی‌حافظه هم پایین‌تر چیزی خودکار باز نمی‌شود
    }
    return history.replaceState(history.state, '', location.pathname + location.hash)
  }
  if (!inApp) return
  // نشان‌ها و یادداشت‌ها در همین مرورگر داخلی‌اند و به مرورگر اصلی نمی‌روند؛ صاحبشان خودش تصمیم می‌گیرد.
  if (readMarks().length || Object.keys(readMarkNotes()).length) return
  try {
    if (sessionStorage.getItem(TRIED)) return
    sessionStorage.setItem(TRIED, '1')
  } catch {
    return
  }
  openOutside()
}
