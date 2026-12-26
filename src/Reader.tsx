import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { FocusEvent, PointerEvent, ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { enterOnFirstTouch } from './fullscreen'
import { GoTo } from './GoTo'
import { rememberPlace } from './lastRead'
import { metricsFor, paginate, type Metrics, type Page } from './layout'
import { NoteText } from './NoteText'
import { fa, loadSurah, rangeLabel, surahs, type Ayah, type Note, type Part, type Surah } from './quran'
import { useSound } from './sound'
import { syncBrowserBar } from './themes'

/**
 * مثل ورق‌زدن مصحف: آیهٔ بعد سمت چپ است و با سوایپ به راست می‌آید (-1).
 * مقدار 1 یعنی برعکس.
 */
const NEXT_SIDE = -1 as 1 | -1

const SLOP = 8 // جابه‌جایی انگشت تا معلوم شود سوایپ است یا کشیدن کلمه
const SHOW_AT = 22 // از این مقدار کشیدن، ترجمه (پایین) یا توضیح (بالا) می‌آید
const HIDE_AT = 12
const FULL_AT = 150 // از این مقدار بالا کشیدن، توضیح کل صفحه را می‌گیرد
const DROP_AT = 60 // در حالت تمام‌صفحه، از این مقدار پایین کشیدن آیه برمی‌گردد

type Gesture = {
  id: number
  x: number
  y: number
  /** whole: پایین کشیدنِ جای خالی یا شمارهٔ آیه؛ معنی همهٔ آیهٔ روی صفحه می‌آید */
  mode: 'wait' | 'swipe' | 'pull' | 'whole' | 'lift' | 'grow' | 'none'
  /** از این مقدار بالا کشیدن، توضیح تمام‌صفحه می‌شود */
  fullAt: number
  startOffset: number
  /** کلمهٔ زیر انگشت و کلمه‌های هم‌ترکیبش؛ همه با هم پایین می‌آیند */
  words: HTMLElement[]
  /** توضیحی که کلمهٔ زیر انگشت جزو آن است؛ با کشیدن به بالا می‌آید */
  note?: Note
  /** انگشت روی هیچ کلمه‌ای نیست (شمارهٔ آیه یا جای خالی)؛ بالا کشیدنش جای آیه در سوره را می‌آورد */
  blank: boolean
  trail: { x: number; t: number }[]
}

const learned = (key: string) => {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}
const learn = (key: string) => {
  try {
    localStorage.setItem(key, '1')
  } catch {
    // حالت خصوصی مرورگر: راهنما دفعهٔ بعد دوباره می‌آید
  }
}

export function Reader(props: { surah: number; startAyah: number; onClose: () => void }) {
  const { surah, startAyah, onClose } = props
  const [data, setData] = useState<Surah>()
  const [failed, setFailed] = useState(false)
  const [size, setSize] = useState<{ w: number; h: number }>()
  const stage = useRef<HTMLDivElement>(null)

  const load = useCallback(() => {
    setFailed(false)
    loadSurah(surah).then(setData, () => setFailed(true))
  }, [surah])
  useEffect(load, [load])
  useEffect(syncBrowserBar, [])

  useLayoutEffect(() => {
    const el = stage.current!
    const read = () =>
      setSize((s) =>
        s?.w === el.clientWidth && s.h === el.clientHeight ? s : { w: el.clientWidth, h: el.clientHeight },
      )
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <main className="reader" ref={stage}>
      {data && size && size.w > 0 && (
        <Pager surah={surah} ayahs={data.ayahs} parts={data.parts} size={size} startAyah={startAyah} />
      )}
      {failed && (
        <div className="failed" role="alert">
          <p>سوره بار نشد. اینترنت را بررسی کن.</p>
          <button type="button" onClick={load}>
            دوباره
          </button>
        </div>
      )}
      <button type="button" className="back" aria-label="فهرست سوره‌ها" onClick={onClose}>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </main>
  )
}

function Pager(props: {
  surah: number
  ayahs: Ayah[]
  parts?: Part[]
  size: { w: number; h: number }
  startAyah: number
}) {
  const { surah, ayahs, parts, size, startAyah } = props
  const metrics = useMemo(() => metricsFor(size.w, size.h), [size])
  const pages = useMemo(() => paginate(ayahs, metrics), [ayahs, metrics])

  // جای کاربر با «آیه و کلمه» نگه داشته می‌شود تا با چرخش گوشی گم نشود.
  const [pos, setPos] = useState(() => ({
    ayah: Math.min(ayahs.length, Math.max(1, startAyah)),
    word: 0,
  }))
  const index = useMemo(
    () => pages.findIndex((p) => p.ayah === pos.ayah && pos.word >= p.first && pos.word <= p.last),
    [pages, pos],
  )
  const page = pages[index]
  /** بخشی از سوره که این آیه در آن است؛ ‎-1 اگر سوره بخش‌بندی نشده باشد */
  const partIndex = parts?.findIndex((p) => page.ayah >= p.from && page.ayah <= p.to) ?? -1
  const part = parts?.[partIndex]
  const sound = useSound(surah, page.ayah)
  const playing = sound.state === 'loading' || sound.state === 'on'

  const track = useRef<HTMLDivElement>(null)
  const gesture = useRef<Gesture | null>(null)
  /** whole یعنی معنی همهٔ آیهٔ روی صفحه است، نه یک عبارت */
  const [gloss, setGloss] = useState({ text: '', on: false, whole: false })
  /**
   * آنچه زیر آیه می‌آید: توضیح یک عبارت، یا اگر part صفر یا بیشتر باشد، جای آیه در سوره.
   * full یعنی کل صفحه را گرفته است.
   */
  const [note, setNote] = useState({
    item: undefined as Note | undefined, phrase: '', part: -1, on: false, full: false, preview: false,
  })
  const related = note.item?.related
  /** عبارتی که توضیحش بعد از برداشتن انگشت هنوز روی صفحه است */
  const held = useRef<HTMLElement[]>([])
  const [hints, setHints] = useState(() => ({
    pull: !learned('learned-pull'),
    whole: !learned('learned-whole'),
    part: !learned('learned-part'),
    swipe: !learned('learned-swipe'),
  }))

  useEffect(() => {
    history.replaceState(history.state, '', `#/${surah}/${pos.ayah}`)
  }, [surah, pos.ayah])

  const readOffset = () => new DOMMatrixReadOnly(getComputedStyle(track.current!).transform).m41
  const moveTrack = (x: number, ms = 0) => {
    const el = track.current!
    el.style.transition = ms ? `transform ${ms}ms cubic-bezier(0.22, 0.8, 0.24, 1)` : 'none'
    el.style.transform = `translate3d(${x}px, 0, 0)`
  }

  const settle = (delta: number, speed = 0) => {
    const next = pages[index + delta]
    let from = readOffset()
    if (delta && next) {
      closeNote()
      flushSync(() => {
        setPos({ ayah: next.ayah, word: next.first })
        setGloss((g) => ({ ...g, on: false }))
        if (hints.swipe) setHints((h) => ({ ...h, swipe: false }))
      })
      learn('learned-swipe')
      // فقط با ورق زدن ثبت می‌شود؛ سر زدن به یک سوره جای خواندن را عوض نمی‌کند.
      rememberPlace({ surah, ayah: next.ayah })
      // صفحه‌ها یک خانه جابه‌جا شدند؛ ریل همان‌قدر برعکس می‌رود تا پرشی دیده نشود.
      from += delta * NEXT_SIDE * size.w
      moveTrack(from)
      track.current!.getBoundingClientRect()
    }
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches
    const ms = speed > 0 ? Math.min(420, Math.max(220, (Math.abs(from) / speed) * 1.6)) : 380
    moveTrack(0, still ? 0 : ms)
  }

  /** رفتن به آیهٔ دلخواه. جای خواندن با این ثبت نمی‌شود، چون شاید فقط سر زدن باشد؛ با اولین ورق زدن ثبت می‌شود. */
  const goTo = (ayah: number) => {
    closeNote()
    setGloss((g) => ({ ...g, on: false }))
    setPos({ ayah, word: 0 })
    moveTrack(0)
  }

  const wordAt = (target: Element) => target.closest<HTMLElement>('[data-word]')
  const wordsBetween = (el: HTMLElement, from: number, to: number) =>
    [...el.closest('.ayah')!.querySelectorAll<HTMLElement>('[data-word]')].filter((w) => {
      const i = Number(w.dataset.word)
      return i >= from && i <= to
    })
  const phraseAt = (el: HTMLElement) => {
    const { words } = ayahs[page.ayah - 1]
    let from = Number(el.dataset.word)
    let to = from
    while (words[from][2]) from--
    while (words[to + 1]?.[2]) to++
    return wordsBetween(el, from, to)
  }
  const noteAt = (el: HTMLElement) => {
    const i = Number(el.dataset.word)
    return ayahs[page.ayah - 1].notes?.find((n) => i >= n.from && i <= n.to)
  }
  // ترجمه حتی در آیهٔ چندصفحه‌ای، یک جمله‌بندی مستقل از شکست سطرهای عربی دارد.
  const wholeText = () => ayahs[page.ayah - 1].meaning ?? 'معنی آیه بار نشد. دوباره سوره را باز کن.'

  const holdWords = (words: HTMLElement[]) => {
    for (const el of words) el.classList.add('pulled')
    track.current!.classList.add('pulling')
  }
  const releaseWords = (words: HTMLElement[]) => {
    for (const el of words) {
      el.classList.remove('pulled')
      el.style.transform = ''
    }
    track.current?.classList.remove('pulling', 'resting')
  }
  /** انگشت برداشته شده و این کلمه‌ها پررنگ می‌مانند؛ بقیهٔ آیه کمتر کم‌رنگ می‌شود تا خوانا بماند. */
  const rest = (words: HTMLElement[]) => {
    for (const el of words) el.style.transform = ''
    held.current = words
    track.current!.classList.add('resting')
  }
  const closeNote = () => {
    releaseWords(held.current)
    held.current = []
    setNote((n) => (n.on ? { ...n, on: false, full: false } : n))
  }
  /** هر چه بعد از برداشتن انگشت روی صفحه مانده است: توضیح، یا معنی‌ای که با لمس یا پایین کشیدن آمده */
  const closeShown = () => {
    closeNote()
    setGloss((g) => (g.on ? { ...g, on: false } : g))
  }
  const openNote = (n: Note) =>
    setNote({
      item: n,
      preview: false,
      phrase: ayahs[page.ayah - 1].words
        .slice(n.from, n.to + 1)
        .map((w) => w[0])
        .join(' '),
      part: -1,
      on: true,
      full: false,
    })
  const openPart = () => {
    setNote({ item: undefined, preview: false, phrase: '', part: partIndex, on: true, full: false })
    learn('learned-part')
  }
  const setFull = (full: boolean) => setNote((n) => (n.full === full ? n : { ...n, full, preview: false }))
  const togglePreview = () => setNote((n) => ({ ...n, preview: !n.preview }))
  // با چرخش گوشی کلمه‌ها جابه‌جا می‌شوند.
  useEffect(closeShown, [size])

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (gesture.current || !e.isPrimary || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    const el = wordAt(e.target as Element)
    const startOffset = readOffset()
    moveTrack(startOffset)
    gesture.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      mode: 'wait',
      startOffset,
      // کلمهٔ نزدیک لبهٔ بالا جای زیادی برای بالا رفتن ندارد.
      fullAt: Math.min(FULL_AT, size.h * 0.28, e.clientY * 0.7),
      words: el ? phraseAt(el) : [],
      note: el ? noteAt(el) : undefined,
      blank: !el,
      trail: [{ x: e.clientX, t: e.timeStamp }],
    }
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    const dx = e.clientX - g.x
    const dy = e.clientY - g.y

    if (g.mode === 'wait') {
      if (Math.hypot(dx, dy) < SLOP) return
      // توضیحِ باز با هر لمسی بسته می‌شود، مگر این‌که کاربر بخواهد با بالا کشیدن بزرگش کند.
      const up = -dy > Math.abs(dx)
      const open = held.current
      if (up && note.on && (open.length || note.part >= 0) && (!g.note || open.includes(g.words[0]))) {
        g.mode = 'grow'
        moveTrack(0, 200)
        return
      }
      closeShown()
      if (Math.abs(dx) > Math.abs(dy)) g.mode = 'swipe'
      else if (dy > 0 && g.words.length) {
        g.mode = 'pull'
        moveTrack(0, 200)
        holdWords(g.words)
      } else if (dy > 0) {
        // انگشت روی هیچ کلمه‌ای نیست: همهٔ کلمه‌های صفحه با هم پایین می‌آیند.
        g.mode = 'whole'
        moveTrack(0, 200)
        g.words = [...track.current!.querySelectorAll<HTMLElement>('.panel:not([inert]) [data-word]')]
        holdWords(g.words)
      } else if (dy < 0 && g.note) {
        g.mode = 'lift'
        moveTrack(0, 200)
        g.words = wordsBetween(g.words[0], g.note.from, g.note.to)
        holdWords(g.words)
      } else if (dy < 0 && g.blank && part) {
        // بالا کشیدنِ شمارهٔ آیه یا جای خالی: این آیه کجای سوره است. آیه کم‌رنگ نمی‌شود.
        g.mode = 'lift'
        moveTrack(0, 200)
      } else {
        g.mode = 'none'
        moveTrack(0, 200)
      }
    }

    if (g.mode === 'swipe') {
      g.trail.push({ x: e.clientX, t: e.timeStamp })
      while (g.trail.length > 2 && e.timeStamp - g.trail[0].t > 90) g.trail.shift()
      const toward = dx * NEXT_SIDE < 0 ? 1 : -1
      moveTrack(g.startOffset + (pages[index + toward] ? dx : dx * 0.25))
    } else if (g.mode === 'pull' || g.mode === 'whole' || g.mode === 'lift') {
      // کلمه با کمی مقاومت دنبال انگشت می‌آید و از خط خودش زیاد دور نمی‌شود.
      const way = g.mode === 'lift' ? -1 : 1
      const pull = Math.max(0, dy * way)
      const max = metrics.lineHeight * 0.32
      const y = way * max * (1 - Math.exp(-pull / (max * 1.6)))
      for (const el of g.words) el.style.transform = `translate3d(0, ${y}px, 0)`
      if (g.mode === 'lift') {
        if (pull >= SHOW_AT) {
          if (!note.on) g.note ? openNote(g.note) : openPart()
          if (pull >= g.fullAt) setFull(true)
          else if (pull < g.fullAt - 40) setFull(false)
        } else if (pull < HIDE_AT && note.on) setNote((n) => ({ ...n, on: false }))
      } else if (pull >= SHOW_AT) {
        const whole = g.mode === 'whole'
        const text = whole ? wholeText() : ayahs[page.ayah - 1].words[Number(g.words[0].dataset.word)][1]
        if (!gloss.on || gloss.text !== text || gloss.whole !== whole) setGloss({ text, on: true, whole })
        learn(whole ? 'learned-whole' : 'learned-pull')
      } else if (pull < HIDE_AT && gloss.on) setGloss((s) => ({ ...s, on: false }))
    } else if (g.mode === 'grow') setFull(-dy >= DROP_AT)
  }

  const onPointerEnd = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    if (!g || g.id !== e.pointerId) return
    gesture.current = null
    /** لمس ساده روی یک کلمه، بی کشیدن */
    const tap = g.mode === 'wait' && e.type === 'pointerup' && g.words.length > 0
    /** معنی همهٔ آیه آمده و انگشت برداشته شده است */
    const stays = g.mode === 'whole' && gloss.on
    // عوض شدن اندازهٔ صفحه هر چه را روی صفحه مانده می‌بندد؛ پس بعد از این‌ها، لمس بعدی.
    if (e.type === 'pointerup' && g.mode !== 'lift' && g.mode !== 'grow' && !tap && !stays) enterOnFirstTouch()

    if (g.mode === 'pull' || g.mode === 'whole') {
      releaseWords(g.words)
      const hint = g.mode
      if (gloss.on && hints[hint]) setHints((h) => ({ ...h, [hint]: false }))
      // معنی همهٔ آیه چند خط است و با انگشتِ نگه‌داشته خوانده نمی‌شود؛ تا لمس بعدی می‌ماند.
      if (!stays) setGloss((s) => ({ ...s, on: false }))
      return
    }
    if (g.mode === 'lift') {
      if (!note.on) return releaseWords(g.words)
      // دست جلوی پایین صفحه را می‌گیرد؛ پس توضیح می‌ماند تا انگشت دوباره به صفحه بخورد.
      rest(g.words)
      if (!g.note && hints.part) setHints((h) => ({ ...h, part: false }))
      return
    }
    if (g.mode === 'swipe' && e.type === 'pointerup') {
      const dx = e.clientX - g.x
      const first = g.trail[0]
      const v = (e.clientX - first.x) / Math.max(1, e.timeStamp - first.t)
      const flick = Math.abs(v) > 0.3 && Math.sign(v) === Math.sign(dx)
      const far = Math.abs(dx) > size.w * 0.3 && Math.abs(v) < 0.3
      settle(flick || far ? (dx * NEXT_SIDE < 0 ? 1 : -1) : 0, Math.abs(v))
      return
    }
    if (g.mode === 'grow') return
    if (g.mode === 'wait') {
      // لمس دوبارهٔ همان عبارت، یا لمس هر جای دیگر، معنی را می‌بندد.
      const again = gloss.on && !gloss.whole && held.current[0] === g.words[0]
      closeShown()
      if (tap && !again) {
        // لمس کلمه: معنی‌اش می‌آید و تا لمس بعدی می‌ماند.
        setGloss({ text: ayahs[page.ayah - 1].words[Number(g.words[0].dataset.word)][1], on: true, whole: false })
        holdWords(g.words)
        rest(g.words)
        learn('learned-pull')
        if (hints.pull) setHints((h) => ({ ...h, pull: false }))
      }
    }
    settle(0)
  }

  const settleRef = useRef(settle)
  settleRef.current = settle
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (gesture.current) return
      if (note.on && (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'Escape')) {
        e.preventDefault()
        if (note.preview && e.key !== 'ArrowUp') togglePreview()
        else setFull(e.key === 'ArrowUp')
      } else if (note.full) return
      else if (e.key === 'ArrowRight') settleRef.current(NEXT_SIDE)
      else if (e.key === 'ArrowLeft') settleRef.current(-NEXT_SIDE)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [note.on, note.full, note.preview])

  // با صفحه‌کلید: رفتن روی هر کلمه با Tab ترجمه‌اش و اگر داشت توضیحش را نشان می‌دهد.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const el = e.target as HTMLElement
    if (el.dataset.word === undefined || !el.matches(':focus-visible')) return
    setGloss({ text: ayahs[page.ayah - 1].words[Number(el.dataset.word)][1], on: true, whole: false })
    const found = noteAt(el)
    if (found) openNote(found)
  }
  const onBlur = () => {
    if (gesture.current || note.full) return
    setGloss((g) => (g.on ? { ...g, on: false } : g))
    closeNote()
  }

  const textTop = (size.h - page.lines.length * metrics.lineHeight) / 2
  // حرکت‌ها یکی‌یکی گفته می‌شوند: اول معنی کلمه، بعد معنی همهٔ آیه، بعد جای آیه در سوره.
  const wholeHint = hints.whole && !hints.pull
  const partHint = hints.part && !hints.pull && !hints.whole && !!part
  // در هر آیه‌ای می‌آیند، نه فقط آیهٔ اول: خیلی‌ها با «ادامهٔ خواندن» یا جستجو وسط سوره باز می‌کنند.
  const showHints = !gloss.on && !note.on && (hints.pull || wholeHint || partHint || hints.swipe)
  const surahName = surahs[surah - 1].name
  /** بخشی که الان زیر آیه یا در تمام‌صفحه نشان داده می‌شود */
  const shown = parts?.[note.part]

  // توضیح بلند در گوشی کوچک: قلم تا جایی ریز می‌شود که متن در جایش جا شود.
  const glossBox = useRef<HTMLParagraphElement>(null)
  const [longMeaning, setLongMeaning] = useState(false)
  const noteBox = useRef<HTMLDivElement>(null)
  const fullBox = useRef<HTMLDivElement>(null)
  const hintsBox = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    // اول زیر دکمه‌های بالا؛ اگر با قلم خوانا جا نشد، از کنار دکمه‌ها تا لبهٔ صفحه و با قلم کمی ریزتر،
    // تا معنی بلند در گوشی کوچک روی خط اول آیه نیفتد.
    const el = glossBox.current!
    const box = el.parentElement!
    box.classList.remove('tight')
    let room = fitFont(el, textTop, 16)
    if (el.offsetHeight > room) {
      box.classList.add('tight')
      room = fitFont(el, textTop, gloss.whole ? 16 : 14)
    }
    setLongMeaning(gloss.whole && el.offsetHeight > room)
  }, [gloss.text, gloss.whole, size, textTop])
  // زیر آیهٔ پنج‌خطی جا کم است.
  useLayoutEffect(() => {
    fitFont(hintsBox.current!, textTop, 13)
  }, [hints, partHint, size, textTop])
  useLayoutEffect(() => {
    // متنی که با قلم خوانا جا نشود پایینش محو می‌شود؛ با بیشتر بالا کشیدن همه‌اش دیده می‌شود.
    const el = noteBox.current!
    el.classList.remove('cut')
    el.style.maxHeight = ''
    const room = fitFont(el, textTop, 16)
    if (el.offsetHeight > room) {
      el.classList.add('cut')
      el.style.maxHeight = `${room}px`
    }
    const full = fullBox.current!
    full.classList.remove('brief')
    const fullRoom = fitFont(full, size.h, 15)
    if (full.offsetHeight > fullRoom) {
      // سه بخش با قلم خوانا جا نشدند: از بخش قبل و بعد فقط عنوان می‌ماند.
      full.classList.add('brief')
      fitFont(full, size.h, 15)
    }
    full.parentElement!.scrollTop = 0
  }, [note.item, note.part, note.preview, note.full, size, textTop])

  return (
    <>
      <div
        className="stage"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onContextMenu={(e) => e.preventDefault()}
        onFocus={onFocus}
        onBlur={onBlur}
      >
        <div className="track" ref={track}>
          {[-2, -1, 0, 1, 2].map((d) => {
            const p = pages[index + d]
            if (!p) return null
            return (
              <div
                key={`${p.ayah}-${p.part}`}
                className="panel"
                inert={d !== 0}
                style={{ transform: `translate3d(${d * NEXT_SIDE * size.w}px, 0, 0)` }}
              >
                <AyahText page={p} ayah={ayahs[p.ayah - 1]} metrics={metrics} />
              </div>
            )
          })}
        </div>
      </div>

      <div className="above" style={{ height: textTop }}>
        <p
          ref={glossBox}
          className={`gloss${gloss.on && !longMeaning ? ' on' : ''}${gloss.whole ? ' whole' : ''}`}
          aria-live="polite"
        >
          {gloss.text.split(/(\[[^\]]*\]+|\([^)]*\))/).map((part, i, all) =>
            // داخل پرانتز و قلاب، توضیحِ افزوده است نه معنی خود کلمه.
            i % 2 ? (
              <span className={all[i + 1]?.trim() || !all[0].trim() ? 'note mid' : 'note'} key={i}>
                {part}
              </span>
            ) : (
              part
            ),
          )}
        </p>
      </div>

      <div className="below" style={{ height: textTop }}>
        <div ref={noteBox} className="explain" data-on={note.on} aria-live="polite">
          {shown ? <PartText part={shown} /> : <NoteText nozul={note.item?.nozul} text={note.item?.text ?? ''} />}
        </div>
        <div ref={hintsBox} className={showHints ? 'hints on' : 'hints'} aria-hidden={!showHints}>
          {hints.pull && <p>کلمه را لمس کن؛ معنی‌اش بالای آیه می‌آید.</p>}
          {wholeHint && <p>جای خالی را پایین بکش تا معنی کل آیه را ببینی.</p>}
          {partHint && <p>جای خالی را بالا بکش تا پیوند آیه‌ها را ببینی.</p>}
          {hints.swipe && <p>برای آیهٔ بعد، صفحه را به {NEXT_SIDE === 1 ? 'چپ' : 'راست'} بکش.</p>}
        </div>
      </div>

      <div className={gloss.on ? 'where off' : 'where'}>
        {sound.state === 'failed' ? (
          <span role="alert">صدا پخش نشد. اینترنت را بررسی کن.</span>
        ) : (
          <GoTo count={ayahs.length} hidden={gloss.on} onGo={goTo}>
            <span lang="ar">{surahName}</span>
            <span>{fa(page.ayah)}</span>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="m3 4.5 3 3 3-3" />
            </svg>
            {part && <span className="where-part">{part.title}</span>}
          </GoTo>
        )}
      </div>

      <button
        type="button"
        className="listen"
        data-state={sound.state}
        aria-label={playing ? 'قطع صدا' : 'شنیدن آیه و ترجمه'}
        onClick={sound.toggle}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          {playing ? (
            <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />
          ) : (
            <path
              d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
        </svg>
      </button>

      {gloss.on && longMeaning && (
        <LongMeaning title={`${surahName}، آیهٔ ${fa(page.ayah)}`} text={gloss.text} onClose={closeShown} />
      )}
      <FullNote open={note.full} preview={note.preview} onDrop={() => note.preview ? togglePreview() : setFull(false)}>
        <div ref={fullBox} className="full-text">
          {shown ? (
            // سیاق: بخش قبل، همین بخش و بخش بعد
            <div className="around">
              {[-1, 0, 1].map((d) => {
                const p = parts![note.part + d]
                return (
                  p && (
                    <div key={p.from} className={d ? undefined : 'here'}>
                      <PartText part={p} />
                    </div>
                  )
                )
              })}
            </div>
          ) : (
            <>
              {note.preview && related ? (
                <div className="related-verse" aria-live="polite">
                  <p className="related-title">{surahs[related.surah - 1].name}، آیهٔ {fa(related.ayah)}</p>
                  <p lang="ar">{related.arabic}</p>
                  <p>{related.meaning}</p>
                </div>
              ) : (
                <>
                  <p className="full-phrase" lang="ar">{note.phrase}</p>
                  {note.item && <NoteText nozul={note.item.nozul} text={note.item.text} source={note.item.source} />}
                </>
              )}
              {related && (
                <button type="button" className="related-link" onClick={togglePreview}>
                  {note.preview ? 'بازگشت به تفسیر' : `آیهٔ مرتبط · ${surahs[related.surah - 1].name}، ${fa(related.ayah)}`}
                  <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                    <path d={note.preview ? 'm6 3 5 5-5 5' : 'm10 3-5 5 5 5'} fill="none" stroke="currentColor" strokeWidth="1.5" />
                  </svg>
                </button>
              )}
            </>
          )}
        </div>
      </FullNote>
    </>
  )
}

function LongMeaning({ title, text, onClose }: { title: string; text: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const el = dialog.current!
    el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog className="long-meaning" ref={dialog} onCancel={onClose} aria-label={title}
      onKeyDown={(e) => e.stopPropagation()}>
      <button type="button" onClick={onClose}>بازگشت به آیه</button>
      <article onClick={onClose}>
        <h2>{title}</h2>
        <p>{text}</p>
      </article>
    </dialog>
  )
}

/** قلم el را تا min ریز می‌کند تا در room (منهای حاشیهٔ جعبه‌اش) جا شود؛ جای خالص را برمی‌گرداند. */
function fitFont(el: HTMLElement, room: number, min: number) {
  const { paddingTop, paddingBottom } = getComputedStyle(el.parentElement!)
  room -= parseFloat(paddingTop) + parseFloat(paddingBottom)
  el.style.fontSize = ''
  for (let size = parseFloat(getComputedStyle(el).fontSize); el.offsetHeight > room && size > min; size--)
    el.style.fontSize = `${size - 1}px`
  return room
}

/** یک بخش سوره: عنوان، آیه‌هایش، و این‌که چه می‌گوید و به قبلش چه ربطی دارد. */
function PartText({ part }: { part: Part }) {
  return (
    <>
      <p>
        <b className="part-title">{part.title}</b> <span className="part-range">{rangeLabel(part)}</span>
      </p>
      <p>{part.text}</p>
    </>
  )
}

/** توضیح در کل صفحه؛ با پایین کشیدن کنار می‌رود و آیه برمی‌گردد. */
function FullNote(props: { open: boolean; preview: boolean; onDrop: () => void; children: ReactNode }) {
  const { open, preview, onDrop, children } = props
  const box = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; y: number; top: number } | null>(null)
  const [hint, setHint] = useState(() => !learned('learned-drop'))

  const follow = (y: number | null) => {
    const el = box.current!
    el.style.transition = y === null ? '' : 'none'
    el.style.transform = y === null ? '' : `translate3d(0, ${y}px, 0)`
  }
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (drag.current || !e.isPrimary || e.button !== 0) return
    // گرفتن لمس روی خود دکمه، کلیک روی آیهٔ مرتبط را به زمینه منتقل می‌کند.
    if (!(e.target as Element).closest('button')) e.currentTarget.setPointerCapture(e.pointerId)
    drag.current = { id: e.pointerId, y: e.clientY, top: content.current!.scrollTop }
  }
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    const dy = e.clientY - d.y
    if (Math.abs(dy) > SLOP) e.currentTarget.setPointerCapture(e.pointerId)
    content.current!.scrollTop = Math.max(0, d.top - dy)
    if (!preview && d.top === 0) follow(Math.max(0, dy))
  }
  const onEnd = (e: PointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (d?.id !== e.pointerId) return
    drag.current = null
    follow(null)
    if (e.type !== 'pointerup' || d.top > 0 || e.clientY - d.y < DROP_AT) return
    if (!preview) {
      learn('learned-drop')
      setHint(false)
    }
    onDrop()
  }

  return (
    <div
      ref={box}
      className={open ? 'full on' : 'full'}
      aria-hidden={!open}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onEnd}
      onPointerCancel={onEnd}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div className="full-content" ref={content}>{children}</div>
      {hint && !preview && <p className="full-hint">برای برگشتن به آیه، پایین بکش.</p>}
    </div>
  )
}

const AyahText = memo(function AyahText({ page, ayah, metrics }: { page: Page; ayah: Ayah; metrics: Metrics }) {
  const noteOf = (i: number) => ayah.notes?.find((n) => i >= n.from && i <= n.to)
  // عبارتی که در دو خط افتاده یک نشانه دارد، در خطی که کلمه‌های بیشتری از آن هست.
  const markedLine = (n: Note) => {
    const count = page.lines.map((line) => line.filter((i) => noteOf(i) === n).length)
    return count.indexOf(Math.max(...count))
  }
  const word = (i: number) => (
    <span key={i} className="word" data-word={i} tabIndex={ayah.words[i][2] ? undefined : 0} style={{ paddingInline: metrics.gap / 2 }}>
      {ayah.words[i][0]}
    </span>
  )
  return (
    <div className="ayah" lang="ar" style={{ fontSize: metrics.fontSize, lineHeight: `${metrics.lineHeight}px` }}>
      {page.lines.map((line, row) => (
        <div className="line" key={line[0]}>
          {page.part > 0 && row === 0 && (
            <span className="more" style={{ width: metrics.fontSize }} aria-label="ادامهٔ آیه">
              …
            </span>
          )}
          {line.map((i, k) => {
            const n = noteOf(i)
            if (!n) return word(i)
            if (k && noteOf(line[k - 1]) === n) return null
            return (
              <span className="noted" key={i}>
                {line.filter((j) => noteOf(j) === n).map(word)}
                {markedLine(n) === row && (
                  <span className="dots">
                    {n.nozul && <i className="dot-nozul" />}
                    {n.text && <i className="dot-explain" />}
                  </span>
                )}
              </span>
            )
          })}
          {line.includes(ayah.words.length - 1) && (
            <span className="end" style={{ paddingInline: metrics.gap / 2 }}>
              {ayah.end}
            </span>
          )}
          {page.part < page.parts - 1 && line.includes(page.last) && (
            <span className="more" style={{ width: metrics.fontSize }} aria-label="ادامه دارد">
              …
            </span>
          )}
        </div>
      ))}
    </div>
  )
})
