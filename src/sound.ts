import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import { fa, surahs } from './quran'
import { currentReciter, translationOn } from './voices'

/** ترجمهٔ مکارم با صدای کبیری؛ بعد از تلاوت هر آیه */
const TRANSLATION = 'translations/Makarem_Kabiri_16Kbps'

interface Clip {
  ayah: number
  translation: boolean
  url: string
}

const three = (n: number) => String(n).padStart(3, '0')
const file = (voice: string, surah: number, ayah: number) =>
  `https://everyayah.com/data/${voice}/${three(surah)}${three(ayah)}.mp3`

/** صداهای یک صفحه به ترتیب. صفحهٔ عنوان سوره (آیهٔ صفر) «بسم الله» دارد، جز حمد که آیهٔ اول خودش است و توبه. */
function clipsOf(surah: number, from: number, to: number): Clip[] {
  const reciter = currentReciter().id
  if (!from) return surah === 1 || surah === 9 ? [] : [{ ayah: 0, translation: false, url: file(reciter, 1, 1) }]
  const list: Clip[] = []
  for (let n = from; n <= to; n++) {
    list.push({ ayah: n, translation: false, url: file(reciter, surah, n) })
    if (translationOn()) list.push({ ayah: n, translation: true, url: file(TRANSLATION, surah, n) })
  }
  return list
}

/** اولین صدای صفحهٔ بعد، تا میان دو صفحه مکث نیفتد */
const clipAfter = (surah: number, to: number): Clip | undefined =>
  to < surahs[surah - 1].ayahs ? clipsOf(surah, to + 1, to + 1)[0] : surahs[surah] && clipsOf(surah + 1, 0, 0)[0]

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
  /** صدایی که الان پخش می‌شود و صداهای بعدی همین صفحه */
  const now = useRef<Clip | null>(null)
  const rest = useRef<Clip[]>([])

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

  /** صدای بعدی همراه صدای فعلی دانلود می‌شود تا میانشان مکثی نباشد. */
  const preload = () => {
    const following = rest.current[0] ?? clipAfter(surah, to)
    if (following) ahead.current!.src = following.url
  }

  const next = () => {
    const el = player.current
    if (!el) return
    clearTimeout(timer.current)
    const clip = rest.current.shift()
    if (!clip) return turnPage()
    now.current = clip
    preload()
    setState('loading')
    el.src = clip.url
    // با عوض کردن قاری، صدای نیمه‌بارشده رها می‌شود؛ آن خطا نیست.
    el.play().catch(() => {
      if (player.current === el && now.current === clip) end('failed')
    })
  }

  /** پخش همین صفحه با پخش‌کنندهٔ فعلی */
  const playPage = () => {
    const el = player.current!
    now.current = null
    rest.current = clipsOf(surah, from, to)
    el.onplaying = () => {
      if (player.current === el) setState('on')
    }
    // تماس تلفنی یا صفحهٔ قفل صدا را نگه داشته است؛ با لمس بلندگو از همان‌جا ادامه می‌یابد.
    el.onpause = () => {
      if (player.current === el && el.paused && !el.ended) setState('off')
    }
    el.onended = () => {
      if (player.current === el) next()
    }
    el.onerror = () => {
      if (player.current === el) end('failed')
    }
    if ('mediaSession' in navigator)
      navigator.mediaSession.metadata = new MediaMetadata({
        title: from ? `${surahs[surah - 1].name}، آیهٔ ${fa(from)}` : surahs[surah - 1].name,
        artist: 'قرآن یُسر',
      })
    if (rest.current.length) next()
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

  /** قاری عوض شد: همان آیه با صدای تازه از اول. */
  const changeReciter = () => {
    if (state === 'failed') return toggle()
    if (!player.current || !now.current) return
    rest.current = clipsOf(surah, now.current.ayah, to)
    next()
  }

  /** ترجمهٔ صوتی روشن یا خاموش شد: تلاوت قطع نمی‌شود، ولی ترجمه‌ای که دارد پخش می‌شود همان لحظه رد می‌شود. */
  const changeTranslation = () => {
    if (state === 'failed') return toggle()
    const el = player.current
    const clip = now.current
    if (!el || !clip) return
    rest.current = clipsOf(surah, clip.ayah, to).filter((c) => c.ayah > clip.ayah || (c.translation && !clip.translation))
    if (el.ended || (clip.translation && !translationOn())) next()
    else preload()
  }

  return { state, toggle, changeReciter, changeTranslation }
}
