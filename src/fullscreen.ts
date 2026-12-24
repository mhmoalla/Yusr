/**
 * در گوشی صفحهٔ آیه تمام‌صفحه است: نوار مرورگر و نوارهای گوشی کنار می‌روند.
 * مرورگر این را فقط در پاسخ به لمس کاربر می‌پذیرد، و بعضی مرورگرها اصلاً ندارند؛ آن‌جا صفحه مثل قبل می‌ماند.
 */

/** الان در صفحهٔ آیه‌ایم و تمام‌صفحه می‌خواهیم */
let wanted = false
/** در این بار باز شدن صفحهٔ آیه، یک بار درخواست شده است */
let asked = false

const root = document.documentElement

// کاربر خودش بیرون آمده (Esc یا دکمهٔ برگشت گوشی)؛ تا سوره را دوباره باز نکند، برنمی‌گردد.
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) wanted = false
})

/** باید درون یک لمس یا کلیک صدا زده شود. */
export function enterFullscreen() {
  wanted = asked = true
  // فقط در گوشی و تبلت؛ در کامپیوتر پنجره همان‌طور که هست می‌ماند.
  if (!matchMedia('(pointer: coarse)').matches) return
  if (document.fullscreenElement || !root.requestFullscreen) return
  root.requestFullscreen({ navigationUI: 'hide' }).then(
    // تا مرورگر آماده شود، شاید کاربر به فهرست برگشته باشد.
    () => {
      if (!wanted) leaveFullscreen()
    },
    () => {},
  )
}

/** صفحهٔ آیه‌ای که با لینک یا تازه‌سازی باز شده، با اولین لمس تمام‌صفحه می‌شود. */
export function enterOnFirstTouch() {
  if (!asked) enterFullscreen()
}

export function leaveFullscreen() {
  wanted = asked = false
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}
