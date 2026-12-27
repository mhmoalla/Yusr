import { useCallback, useEffect, useRef, useState } from 'react'

/** اول خود آیه با صدای سعد الغامدی، بعد ترجمهٔ مکارم با صدای کبیری */
const VOICES = ['Ghamadi_40kbps', 'translations/Makarem_Kabiri_16Kbps']

const three = (n: number) => String(n).padStart(3, '0')

/** پخش آیه‌های from تا to، پشت سر هم؛ با رفتن به آیهٔ دیگر یا بستن سوره خودش قطع می‌شود. */
export function useSound(surah: number, from: number, to: number) {
  const [state, setState] = useState<'off' | 'loading' | 'on' | 'failed'>('off')
  const player = useRef<HTMLAudioElement | null>(null)

  const end = useCallback((then: 'off' | 'failed') => {
    const el = player.current
    player.current = null
    el?.pause()
    setState(then)
  }, [])
  useEffect(() => () => end('off'), [surah, from, to, end])

  const toggle = () => {
    if (player.current) return end('off')
    // هر دو صدا با همین یک پخش‌کننده می‌آیند؛ آیفون پخش‌کنندهٔ دوم را بدون لمس تازه راه نمی‌اندازد.
    const el = new Audio()
    player.current = el
    const urls: string[] = []
    for (let n = from; n <= to; n++)
      for (const v of VOICES) urls.push(`https://everyayah.com/data/${v}/${three(surah)}${three(n)}.mp3`)
    // صدای بعدی همراه صدای فعلی دانلود می‌شود تا میانشان مکثی نباشد.
    const ahead = new Audio()
    ahead.preload = 'auto'
    const fail = () => {
      if (player.current === el) end('failed')
    }
    const next = () => {
      if (player.current !== el) return
      const url = urls.shift()
      if (!url) return end('off')
      if (urls[0]) ahead.src = urls[0]
      setState('loading')
      el.src = url
      el.play().catch(fail)
    }
    el.onplaying = () => {
      if (player.current === el) setState('on')
    }
    el.onended = next
    el.onerror = fail
    next()
  }

  return { state, toggle }
}
