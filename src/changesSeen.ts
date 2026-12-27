import { changes } from './changes'
import { hasReadBefore } from './hints'

const KEY = 'changes-seen'
const total = changes.reduce((sum, { items }) => sum + items.length, 0)

/** از وقتی کاربر آخرین بار «آخرین تغییرات» را دید (یا پیام به‌روز شدن را باز کرد یا بست)، چیزی به فهرست اضافه شده است. */
export function hasUnseenChanges() {
  try {
    const seen = localStorage.getItem(KEY)
    if (seen !== null) return total > Number(seen)
    if (hasReadBefore()) return true
    // برای تازه‌وارد همه چیز تازه است؛ فقط از تغییرهای بعدی خبردار می‌شود.
    markChangesSeen()
    return false
  } catch {
    return false
  }
}

export function markChangesSeen() {
  try {
    localStorage.setItem(KEY, String(total))
  } catch {
    // حالت خصوصی مرورگر: پیامی هم نمی‌آید
  }
}