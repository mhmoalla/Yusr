// صفحهٔ آیات تمام‌صفحه است و فهرست سوره‌ها نه.
// مرورگر فقط هنگام لمس کاربر اجازهٔ تمام‌صفحه می‌دهد و هر بار پیام خودش را نشان می‌دهد؛
// سایت نمی‌تواند آن پیام را خاموش کند.
//
// اگر برنامه روی گوشی نصب شده باشد، manifest آن را از اول تمام‌صفحه باز می‌کند. آنجا نباید
// از مرورگر تمام‌صفحه بخواهیم، وگرنه همان پیام می‌آید. این فقط هنگام بازشدن سنجیده می‌شود،
// چون تمام‌صفحه‌شدنِ معمولی هم بعداً «display-mode: fullscreen» می‌شود.
const installed =
  matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true

let wanted = false

export function enterFullscreen() {
  if (installed) return
  wanted = true
  const root = document.documentElement
  if (document.fullscreenElement || !root.requestFullscreen) return
  root.requestFullscreen({ navigationUI: 'hide' }).then(
    () => {
      if (!wanted) leaveFullscreen() // پیش از آماده‌شدن به فهرست برگشته است
    },
    () => {},
  )
}

export function leaveFullscreen() {
  if (installed) return
  wanted = false
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}
