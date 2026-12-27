import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { fa, surahs } from './quran'

/** اول خود آیه با صدای سعد الغامدی، بعد ترجمهٔ مکارم با صدای کبیری */
const RECITER = 'Ghamadi_40kbps'
const VOICES = [RECITER, 'translations/Makarem_Kabiri_16Kbps']

const three = (n: number) => String(n).padStart(3, '0')
const file = (voice: string, surah: number, ayah: number) =>
  `https://everyayah.com/data/${voice}/${three(surah)}${three(ayah)}.mp3`

/** صداهای یک صفحه به ترتیب. صفحهٔ عنوان سوره (آیهٔ صفر) «بسم الله» دارد، جز حمد که آیهٔ اول خودش است و توبه. */
function filesOf(surah: number, from: number, to: number) {
  if (!from) return surah === 1 || surah === 9 ? [] : [file(RECITER, 1, 1)]
  const list: string[] = []
  for (let n = from; n <= to; n++) for (const v of VOICES) list.push(file(v, surah, n))
  return list
}

/** اولین صدای صفحهٔ بعد، تا میان دو صفحه مکث نیفتد */
const fileAfter = (surah: number, to: number): string | undefined =>
  to < surahs[surah - 1].ayahs ? file(RECITER, surah, to + 1) : filesOf(surah + 1, 0, 0)[0]

/** مکث روی صفحهٔ عنوانی که «بسم الله» ندارد */
const TITLE_PAUSE = 1500
const RETRY = 300

/**
 * نتیجهٔ خواستنِ صفحهٔ بعد: ورق خورد، فعلاً نمی‌شود (خواننده چیزی را باز کرده یا سوره هنوز نرسیده)،
 * قرآن تمام شد، یا سورهٔ بعد بار نشد.
 */
export type Turn = 'turned' | 'wait' | 'over' | 'failed'

/**
 * پخش پیوسته از آیهٔ from: صدای صفحه که تمام شد، turn صفحه را ورق می‌زند و پخش از صفحهٔ تازه ادامه پیدا می‌کند.
 * اگر خود خواننده به آیهٔ دیگری برود یا سوره را ببندد، قطع می‌شود.
 */
export function useSound(surah: number, from: number, to: number, turn: RefObject<() => Turn>) {
  const [state, setState] = useState<'off' | 'loading' | 'on' | 'failed'>('off')
  /** برای همهٔ صفحه‌ها همین یک پخش‌کننده است؛ آیفون پخش‌کنندهٔ دوم را بدون لمس تازه راه نمی‌اندازد. */
  const player = useRef<HTMLAudioElement | null>(null)
  const ahead = useRef<HTMLAudioElement | null>(null)
  const timer = useRef(0)
  /** صفحه را خود پخش ورق زده است، نه خواننده */
  const carry = useRef(false)

  const end = (then: 'off' | 'failed') => {
    const el = player.current
    player.current = null
    clearTimeout(timer.current)
    if (el) {
      el.pause()
      // وگرنه دکمهٔ پخشِ صفحهٔ قفل گوشی همین صدای رهاشده را دوباره راه می‌اندازد.
      el.removeAttribute('src')
      el.load()
    }
    setState(then)
  }

  const turnPage = () => {
    if (!player.current) return
    carry.current = true
    const result = turn.current()
    if (result === 'turned') return
    carry.current = false
    if (result === 'wait') timer.current = window.setTimeout(turnPage, RETRY)
    else end(result === 'over' ? 'off' : 'failed')
  }

  /** پخش همین صفحه با پخش‌کنندهٔ فعلی */
  const playPage = () => {
    const el = player.current!
    const urls = filesOf(surah, from, to)
    const fail = () => {
      if (player.current === el) end('failed')
    }
    const next = () => {
      if (player.current !== el) return
      const url = urls.shift()
      if (!url) return turnPage()
      // صدای بعدی همراه صدای فعلی دانلود می‌شود تا میانشان مکثی نباشد.
      const following = urls[0] ?? fileAfter(surah, to)
      if (following) ahead.current!.src = following
      setState('loading')
      el.src = url
      el.play().catch(fail)
    }
    el.onplaying = () => {
      if (player.current === el) setState('on')
    }
    // تماس تلفنی یا صفحهٔ قفل صدا را نگه داشته است؛ با لمس بلندگو از همان‌جا ادامه می‌یابد.
    el.onpause = () => {
      if (player.current === el && !el.ended) setState('off')
    }
    el.onended = next
    el.onerror = fail
    if ('mediaSession' in navigator)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: from ? `${surahs[surah - 1].name}، آیهٔ ${fa(from)}` : surahs[surah - 1].name,
        artist: 'قرآن یُسر',
      })
    if (urls.length) next()
    else timer.current = window.setTimeout(turnPage, TITLE_PAUSE)
  }

  useEffect(() => {
    if (carry.current) {
      carry.current = false
      if (player.current) playPage()
    }
    return () => {
      if (!carry.current) end('off')
    }
  }, [surah, from, to])

  const toggle = () => {
    const el = player.current
    if (el) {
      if (el.paused && !el.ended && el.hasAttribute('src')) el.play().catch(() => end('failed'))
      else end('off')
      return
    }
    player.current = new Audio()
    ahead.current = new Audio()
    ahead.current.preload = 'auto'
    playPage()
  }

  return { state, toggle }
}
