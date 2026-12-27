import { useState, useSyncExternalStore } from 'react'
import { hasUnseenChanges, markChangesSeen } from './changesSeen'
import { isStale, onStale } from './offline'

/**
 * پیام به‌روز شدن در صفحهٔ اول؛ با لمسش «راهنما» باز می‌شود.
 * اگر این صفحه هنوز نسخهٔ قبلی باشد، همان لمس نسخهٔ تازه را هم می‌آورد.
 */
export function UpdateNotice({ onOpen }: { onOpen: () => void }) {
  const stale = useSyncExternalStore(onStale, isStale)
  const [unseen] = useState(hasUnseenChanges)
  /** نسخه‌ای که پیامش بسته شد؛ اگر بعدش نسخهٔ تازه‌تری بیاید، پیام دوباره می‌آید. */
  const [closed, setClosed] = useState<{ stale: boolean }>()
  if (!(stale || unseen) || closed?.stale === stale) return null

  const open = () => {
    onOpen()
    // راهنما با این نشانه می‌فهمد که پیام دیده شده؛ بعد از بارگذاری دوباره هم می‌ماند.
    history.replaceState({ ...history.state, news: true }, '')
    if (stale) location.reload()
  }
  const close = () => {
    // تغییرهای نسخه‌ای که هنوز باز نشده دیده نشده‌اند؛ خبرش بعد از به‌روز شدن می‌آید.
    if (!stale) markChangesSeen()
    setClosed({ stale })
  }

  return (
    <div className="install update" role="status">
      <button type="button" className="install-button" onClick={open}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3.5 13.9 10.1 20.5 12 13.9 13.9 12 20.5 10.1 13.9 3.5 12 10.1 10.1z" />
        </svg>
        <span>
          امکانات برنامه بیشتر شد. <b>راهنما</b>
        </span>
      </button>
      <button type="button" className="install-close" aria-label="بستن پیام به‌روز شدن" onClick={close}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="m7 7 10 10M17 7 7 17" />
        </svg>
      </button>
    </div>
  )
}