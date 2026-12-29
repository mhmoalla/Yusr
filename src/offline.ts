/**
 * برنامه بدون اینترنت هم باز می‌شود (scripts/sw.js).
 * در مرورگر فقط سوره‌هایی که باز شده‌اند ذخیره می‌شوند؛ در برنامهٔ نصب‌شده کل قرآن، حدود ۳ مگابایت.
 * در لینک وای‌فای (بی https) و هنگام npm run dev کاری نمی‌کند.
 */
export function workOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const worker = navigator.serviceWorker
  const { standalone, connection } = navigator as { standalone?: boolean; connection?: { saveData?: boolean } }

  const saveAll = () => {
    // کاربری که «صرفه‌جویی در داده» را روشن کرده، سوره‌ها را یکی‌یکی می‌گیرد.
    if (!connection?.saveData) worker.ready.then((r) => r.active?.postMessage('save-all'))
  }
  addEventListener('appinstalled', saveAll)
  if (standalone || matchMedia('(display-mode: standalone)').matches) {
    saveAll()
    // نسخهٔ تازه که آمد، سوره‌های عوض‌شده هم گرفته می‌شوند.
    worker.addEventListener('controllerchange', saveAll)
    // برنامه روزها در پس‌زمینه باز می‌ماند؛ اگر دانلود نیمه‌کاره مانده باشد، این‌جا ادامه پیدا می‌کند.
    addEventListener('online', saveAll)
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) saveAll()
    })
  }

  // بعد از باز شدن صفحه، تا اولین نمایش کند نشود.
  addEventListener('load', () => worker.register('./sw.js').catch(() => {}))
  keepFresh(worker)
}

const CHECK_EVERY = 60_000

/** صفحهٔ اول وقتی عوض می‌شود که این‌قدر به آن دست نخورده باشد؛ وگرنه لمس کاربر گم می‌شود. */
const CALM = 1500

/** کاری که با بارگذاری دوباره از دست می‌رود: آماده شدن نصب، جست‌وجو، منوی باز، متن تمام‌صفحه، پخش صدا */
const BUSY = '.install[aria-busy="true"], .search button, .search input:focus, .theme-backdrop, .full.on, dialog[open], .listen[data-state="on"], .listen[data-state="loading"]'

/** نسخهٔ تازه آماده است، ولی این صفحه هنوز نسخهٔ قبلی است. */
let stale = false
let changed = () => {}
/** برای پیام صفحهٔ اول (UpdateNotice.tsx) */
export const isStale = () => stale
export const onStale = (listener: () => void) => {
  changed = listener
  return () => {
    changed = () => {}
  }
}

/**
 * نسخهٔ تازه خودش جای نسخهٔ باز را می‌گیرد؛ لازم نیست کاربر صفحه را پایین بکشد.
 * برنامهٔ نصب‌شده روزها در پس‌زمینه باز می‌ماند، پس با هر بار برگشتن به آن هم دنبال نسخهٔ تازه می‌گردیم.
 * صفحه فقط وقتی عوض می‌شود که مزاحم نباشد: وقتی کاربر از برنامه بیرون رفته،
 * یا در صفحهٔ اول است و همان لحظه به چیزی دست نمی‌زند. کسی که وسط خواندن است، با برگشتن به صفحهٔ اول نسخهٔ تازه را می‌بیند.
 */
function keepFresh(worker: ServiceWorkerContainer) {
  let touched = 0
  let controlled = !!worker.controller
  let checked = Date.now()

  const refresh = () => {
    // بی‌اینترنت نه: شاید سورهٔ باز در نسخهٔ تازه عوض شده و هنوز دانلود نشده باشد.
    if (!stale || !navigator.onLine || document.querySelector(BUSY)) return
    // جای خواندن در نشانی می‌ماند؛ در راهنما و «دربارهٔ سوره» جای صفحه گم می‌شود، پس آن‌جا صبر می‌کنیم.
    const quiet = document.hidden ? '.home, .reader' : '.home'
    if (!document.querySelector(quiet) || (!document.hidden && Date.now() - touched < CALM)) return
    // فهرست سوره‌ها (SurahList.tsx) از همان‌جا که بود می‌آید.
    if (document.querySelector('.home')) history.replaceState({ ...history.state, scroll: scrollY }, '')
    location.reload()
  }

  for (const type of ['pointerdown', 'pointerup', 'keydown', 'scroll'])
    addEventListener(type, () => (touched = Date.now()), { capture: true, passive: true })

  worker.addEventListener('controllerchange', () => {
    // بار اول، خود همین نسخه ذخیره شده است، نه نسخه‌ای تازه‌تر.
    if (controlled && !stale) {
      stale = true
      changed()
      setInterval(refresh, 500)
    }
    controlled = true
    refresh()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) return refresh()
    if (Date.now() - checked < CHECK_EVERY) return
    checked = Date.now()
    worker.getRegistration().then((r) => r?.update()).catch(() => {})
  })
}
