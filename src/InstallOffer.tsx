import { useSyncExternalStore } from 'react'
import { readMarks } from './markedAyahs'
import { android, apple, cameToInstall, chrome, inApp, openOutside, standalone } from './outside'
import { fa } from './quran'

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
// 'asking' یعنی پنجرهٔ نصب مرورگر باز است؛ 'installing' یعنی کاربر پذیرفته و هنوز تمام نشده؛ 'stalled' یعنی خیلی طول کشیده؛
// 'installed' یعنی همین حالا تمام شد و باید خبرش داده شود.
let ready: InstallEvent | 'asking' | 'installing' | 'stalled' | 'installed' | null = null
/** پیشنهاد صفحهٔ اول بسته است؛ گزینهٔ منو (HomeMenu.tsx) دوباره بازش می‌کند. */
let closed = (saved(CLOSED) || saved(INSTALLED)) && !cameToInstall
/** راه دستی زیر گزینه باز است. */
let help = false
/**
 * برنامه همین حالا روی این گوشی نصب است (related_applications در manifest؛ فقط کروم اندروید).
 * INSTALLED این را نمی‌گوید: بعد از پاک کردن برنامه هم در مرورگر می‌ماند و فقط پیشنهاد صفحهٔ اول را بسته نگه می‌دارد.
 */
let already = false
/** کاربر نصب را زده و رویداد هنوز نرسیده است؛ صفحه می‌گوید نصب دارد آماده می‌شود. */
let waiting = 0
const stopWaiting = () => {
  clearTimeout(waiting)
  waiting = 0
}
/** کروم رویداد نصب را به تازه‌وارد تا ۳۰ ثانیه ماندن در صفحه نمی‌فرستد؛ مرورگرهای دیگر این شرط را ندارند. */
const patience = () => Math.max(6000, chrome ? 36_000 - performance.now() : 0)
/** ذخیرهٔ سوره‌ها بعد از نصب، از scripts/sw.js؛ over یعنی دیگر ادامه نمی‌دهد، حتی اگر کامل نشده باشد. */
let saving: { percent: number; over: boolean } | null = null
/** نصب معمولاً چند ثانیه است؛ بعد از این مدت دیگر نمی‌گوییم «در حال نصب». */
const STALLED = 90_000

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
  already = false
  const asked = waiting
  stopWaiting()
  // مرورگر پنجرهٔ نصب را فقط تا چند ثانیه بعد از لمس باز می‌کند؛ اگر گذشته باشد، صفحه می‌گوید دوباره بزن.
  if (asked) help = true
  setReady(e as InstallEvent)
  if (asked && navigator.userActivation?.isActive) install()
})
addEventListener('appinstalled', () => {
  save(INSTALLED)
  already = true
  help = false
  setReady('installed')
})

navigator.serviceWorker?.addEventListener('message', ({ data }) => {
  if (data?.type !== 'saving') return
  saving = data
  if (ready === 'installed') changed()
})

const phone = apple || android

/**
 * آیفون، فایرفاکس و مرورگر داخل برنامه‌ها رویداد نصب ندارند و کروم هم گاهی آن را نمی‌فرستد؛
 * آن‌جا گزینه می‌ماند و راهش را می‌گوید. فقط وقتی نمی‌آید که بدانیم برنامه همین حالا نصب است.
 */
const byHand = () => phone && !standalone && !already

/** نصب بودن را از خود گوشی می‌پرسد. مرورگری که این را بلد نیست، نصب‌نشده حساب می‌شود تا گزینهٔ نصب گم نشود. */
function checkInstalled() {
  const { getInstalledRelatedApps } = navigator as { getInstalledRelatedApps?: () => Promise<unknown[]> }
  if (!phone || standalone) return
  getInstalledRelatedApps?.call(navigator).then(
    (apps) => {
      if (already === apps.length > 0) return
      already = !already
      if (already && waiting) giveUp()
      else changed()
    },
    () => {},
  )
}
checkInstalled()
// کاربر شاید همین حالا رفته و برنامه را پاک کرده باشد.
document.addEventListener('visibilitychange', () => document.hidden || checkInstalled())

const canInstall = () => (ready ? typeof ready === 'object' : byHand())
/**
 * برای منوی صفحهٔ اول: پیشنهاد را که ببندند، نصب از آن‌جا در دسترس می‌ماند.
 * اگر برنامه نصب است، به‌جای نصب همین را می‌گوید؛ وگرنه کسی که فقط آیکن را برداشته نمی‌فهمد چرا گزینه نیست.
 */
const menuItem = () =>
  canInstall() ? 'install' : phone && !standalone && already && (!ready || ready === 'installed') ? 'installed' : null
export const useInstallItem = () => useSyncExternalStore(subscribe, menuItem)
export const installLabel = phone ? 'نصب روی گوشی' : 'نصب روی کامپیوتر'
export const installedLabel = 'برنامه نصب است'

const giveUp = () => {
  stopWaiting()
  help = true
  changed()
}

function prepare() {
  waiting = window.setTimeout(giveUp, patience())
  checkInstalled()
}

/** اگر مرورگر پنجرهٔ نصب دارد همان را می‌آورد، و اگر هنوز آماده نیست صبر می‌کند و همین را می‌گوید؛ وگرنه راه دستی را زیر گزینه نشان می‌دهد. داخل تلگرام و مانند آن، صفحه را در مرورگر اصلی هم باز می‌کند. */
export function install() {
  if (waiting) return
  if (inApp) openOutside()
  closed = false
  if (typeof ready !== 'object' || !ready) {
    help = false
    if (android && !inApp && !already && 'onbeforeinstallprompt' in window) prepare()
    else help = true
    return changed()
  }
  // هر رویداد فقط یک بار به کار می‌آید؛ اگر کاربر نپذیرد، در گوشی راه دستی می‌ماند.
  const event = ready
  // پایان نصب گاهی پیش از پاسخ پنجره می‌رسد؛ آن را پاک نمی‌کنیم.
  const answer = (next: typeof ready) => ready === 'asking' && setReady(next)
  help = false
  setReady('asking')
  event.prompt().then(
    ({ outcome }) => {
      if (outcome === 'accepted') {
        answer('installing')
        setTimeout(() => ready === 'installing' && setReady('stalled'), STALLED)
      } else {
        closed = saved(CLOSED) || saved(INSTALLED)
        answer(null)
      }
    },
    () => {
      help = true
      answer(null)
    },
  )
}

// از مرورگر دیگری برای نصب آمده است؛ لازم نیست دوباره بزند تا آماده شدن شروع شود.
if (cameToInstall && android && !standalone) install()

function HowTo() {
  if (ready) return <p>نصب آماده شد. حالا «{installLabel}» را بزن.</p>
  if (inApp)
    return (
      <p>
        این‌جا نصب نمی‌شود. اگر صفحه خودش در مرورگر گوشی باز نشد، از منوی همین صفحه آن را در {apple ? 'سافاری' : 'کروم'} باز کن و آن‌جا «نصب روی گوشی» را بزن.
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
  if (already)
    return (
      <>
        <p>شاید فقط آیکنش از صفحهٔ گوشی برداشته شده باشد. در فهرست همهٔ برنامه‌های گوشی «قرآن یُسر» را پیدا کن و آیکنش را به صفحه بکش.</p>
        <p>برای نصب دوباره، اول از تنظیمات گوشی، بخش برنامه‌ها، «قرآن یُسر» را حذف کن. به این صفحه که برگردی، گزینهٔ نصب در منو هست.</p>
      </>
    )
  if (cameToInstall)
    return (
      <p>
        کروم نصب را آماده نکرد. در منوی <bdi>⋮</bdi> دنبال گزینه‌ای با نام «نصب» یا <bdi>Install</bdi> بگرد. اگر نبود، کروم را به‌روز کن و صفحه را در پنجرهٔ معمولی (نه ناشناس) دوباره باز کن.
      </p>
    )
  return (
    <>
      <p>این مرورگر نصب را آماده نکرد. با دکمهٔ زیر، صفحه در گوگل کروم باز می‌شود و نصب آن‌جا ادامه پیدا می‌کند.</p>
      <button type="button" className="install-chrome" onClick={() => openOutside(true)}>
        ادامهٔ نصب در گوگل کروم
      </button>
      {readMarks().length > 0 && <p>آیه‌های نشان‌شده در همین مرورگر می‌مانند و به آن‌جا نمی‌روند.</p>}
      <p>
        اگر باز نشد، در منوی همین مرورگر دنبال گزینه‌ای با نام «نصب»، <bdi>Install</bdi> یا <bdi>Add to Home screen</bdi> بگرد.
      </p>
    </>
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

const Spinner = () => (
  <svg className="install-spinner" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 4a8 8 0 1 1-8 8" />
  </svg>
)

/** با «صرفه‌جویی در داده» سوره‌ها یک‌جا ذخیره نمی‌شوند (offline.ts). */
const savesAll = !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData
const steps = ['آماده شدن', 'نصب', ...(savesAll ? ['ذخیرهٔ سوره‌ها'] : [])]

/**
 * نوار مرحله‌ها. مرورگر درصد آماده شدن و نصب را نمی‌گوید؛ پس آن دو فقط «در جریان» یا «تمام» اند و درصد ساختگی ندارند.
 * درصد ذخیرهٔ سوره‌ها واقعی است.
 */
function Steps({ at, percent }: { at: number; percent?: number }) {
  return (
    <ol className="install-steps">
      {steps.map((name, i) => (
        <li key={name} data-state={i < at ? 'done' : i > at ? undefined : percent === undefined ? 'running' : 'measured'} aria-current={i === at ? 'step' : undefined}>
          <span>
            <span style={i === at && percent !== undefined ? { width: `${percent}%` } : undefined} />
          </span>
          {name}
        </li>
      ))}
    </ol>
  )
}

/**
 * یک ردیف در صفحهٔ اول که نصب برنامه را پیشنهاد می‌دهد؛ اگر کاربر ببنددش، دیگر خودش نمی‌آید و فقط در منو می‌ماند.
 * نصب که تمام شد، همین‌جا خبرش می‌آید. آیفون پایان نصب را به صفحه نمی‌گوید.
 */
export function InstallOffer() {
  useSyncExternalStore(subscribe, () => version)
  if (ready === 'installed') {
    const busy = !!saving && !saving.over
    return (
      <div className="install installed" role="status" aria-busy={busy}>
        <span className="install-button">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" />
          </svg>
          برنامه نصب شد.
        </span>
        <CloseButton label="بستن پیام نصب" onClick={() => setReady(null)} />
        {saving && savesAll && <Steps at={saving.percent < 100 ? 2 : 3} percent={saving.percent} />}
        <div className="install-help">
          {saving && savesAll && (
            // با هر درصد دوباره خوانده نشود.
            <p aria-live="off">
              {busy
                ? `${fa(saving.percent)}٪ از سوره‌ها برای خواندن بدون اینترنت ذخیره شد. لازم نیست منتظر بمانی؛ خود برنامه ادامه می‌دهد.`
                : saving.percent < 100
                  ? 'بقیهٔ سوره‌ها با باز کردن برنامه ذخیره می‌شود.'
                  : 'همهٔ سوره‌ها ذخیره شد و بدون اینترنت هم باز می‌شود.'}
            </p>
          )}
          {android && <p>آیکن «قرآن یُسر» در صفحهٔ اول یا فهرست برنامه‌های گوشی است.</p>}
        </div>
      </div>
    )
  }
  if (ready === 'asking')
    return (
      <div className="install" role="status" aria-busy="true">
        <span className="install-button">
          <Spinner />
          منتظر تأیید تو…
        </span>
        <Steps at={1} />
        <p className="install-help">در پنجره‌ای که مرورگر باز کرده، نصب را بزن.</p>
      </div>
    )
  if (ready === 'installing' || ready === 'stalled') {
    const busy = ready === 'installing'
    return (
      <div className="install" role="status" aria-busy={busy}>
        <span className="install-button">
          {busy && <Spinner />}
          {busy ? 'در حال نصب…' : 'خبری از پایان نصب نرسید.'}
        </span>
        <CloseButton label="بستن پیام نصب" onClick={() => setReady(null)} />
        {busy && <Steps at={1} />}
        <p className="install-help">
          {busy
            ? 'تمام که شد، همین‌جا خبر می‌دهیم.'
            : 'فهرست برنامه‌های گوشی را نگاه کن. اگر «قرآن یُسر» آن‌جا نبود، این صفحه را دوباره باز کن و نصب را بزن.'}
        </p>
      </div>
    )
  }
  // اگر کاربر نصب را زده و معلوم شده از قبل نصب است، جوابش را می‌بیند.
  if (closed || !(canInstall() || (help && already))) return null

  const helping = help
  const toggle = () => {
    if (!helping || ready) return install()
    help = false
    changed()
  }
  const close = () => {
    closed = true
    stopWaiting()
    help = false
    if (!already) save(CLOSED)
    changed()
  }

  return (
    <div className="install" aria-busy={!!waiting}>
      <button type="button" className="install-button" aria-expanded={ready || waiting ? undefined : helping} onClick={toggle}>
        {waiting ? (
          <Spinner />
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={already ? 'm5 12.5 4.5 4.5L19 7.5' : 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14'} />
          </svg>
        )}
        <span aria-live="polite">{waiting ? 'در حال آماده کردن نصب…' : already ? installedLabel : installLabel}</span>
      </button>
      <CloseButton label="بستن پیشنهاد نصب" onClick={close} />
      {(!!waiting || (helping && ready)) && <Steps at={ready ? 1 : 0} percent={ready ? 0 : undefined} />}
      {!!waiting && <p className="install-help">شاید تا نیم دقیقه طول بکشد. همین صفحه را باز نگه دار.</p>}
      {helping && (
        <div className="install-help" role="status">
          <HowTo />
        </div>
      )}
    </div>
  )
}
