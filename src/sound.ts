import { useCallback, useEffect, useRef, useState } from 'react'

/** اول خود آیه با صدای سعد الغامدی، بعد ترجمهٔ مکارم با صدای کبیری */
const VOICES = ['Ghamadi_40kbps', 'translations/Makarem_Kabiri_16Kbps']

const three = (n: number) => String(n).padStart(3, '0')

/** پخش آیه؛ با رفتن به آیهٔ دیگر یا بستن سوره خودش قطع می‌شود. */
export function useSound(surah: number, ayah: number) {
  const [state, setState] = useState<'off' | 'loading' | 'on' | 'failed'>('off')
  const player = useRef<HTMLAudioElement | null>(null)

  const end = useCallback((to: 'off' | 'failed') => {
    const el = player.current
    player.current = null
    el?.pause()
    setState(to)
  }, [])
  useEffect(() => () => end('off'), [surah, ayah, end])

  const toggle = () => {
    if (player.current) return end('off')
    // هر دو صدا با همین یک پخش‌کننده می‌آیند؛ آیفون پخش‌کنندهٔ دوم را بدون لمس تازه راه نمی‌اندازد.
    const el = new Audio()
    player.current = el
    const urls = VOICES.map((v) => `https://everyayah.com/data/${v}/${three(surah)}${three(ayah)}.mp3`)
    // ترجمه همین حالا دانلود می‌شود تا بعد از آیه مکثی نباشد.
    const ahead = new Audio()
    ahead.preload = 'auto'
    ahead.src = urls[1]
    const fail = () => {
      if (player.current === el) end('failed')
    }
    const next = () => {
      if (player.current !== el) return
      const url = urls.shift()
      if (!url) return end('off')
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
