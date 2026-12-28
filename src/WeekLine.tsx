import { useLayoutEffect, useState } from 'react'
import { fa } from './quran'
import { weekRead } from './stats'

/** «یک آیه» در جمله روان‌تر از «۱ آیه» است. */
const ayahs = (n: number) => `${n === 1 ? 'یک' : fa(n)} آیه`

function lineOf() {
  const now = weekRead(0)?.ayahs
  if (now) return `این هفته ${ayahs(now)} خوانده‌ای`
  const before = weekRead(1)?.ayahs
  return before ? `هفتهٔ پیش ${ayahs(before)} خواندی` : ''
}

/**
 * یک سطر کم‌رنگ زیر «ادامهٔ خواندن»: خواندنِ خود کاربر، که رتبه‌بندی را باز می‌کند.
 * فقط از حافظهٔ گوشی؛ رتبه و عدد دیگران این‌جا نمی‌آید. کنار خبر به‌روز شدن پنهان است (styles.css).
 */
export function WeekLine({ onOpen }: { onOpen: () => void }) {
  const [line, setLine] = useState('')
  // نه موقع render: آخرین صفحهٔ سوره‌ای که همین حالا بسته شده بعد از آن شمرده می‌شود (Reader.tsx).
  useLayoutEffect(() => setLine(lineOf()), [])
  if (!line) return null
  return (
    <button type="button" className="week-line" aria-label={`${line}؛ رتبه‌بندی`} onClick={onOpen}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 19.5v-6h5.3v6M9.3 19.5v-13h5.4v13M14.7 19.5V11H20v8.5M3 19.5h18" />
      </svg>
      <span>{line}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="m14 6.5-5.5 5.5 5.5 5.5" />
      </svg>
    </button>
  )
}