import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react'
import { fa, surahs, type Chart, type ChartAyah } from './quran'
import { textScale } from './textSize'
import { zoomSound } from './touchSound'

const GAP_X = 16
const GAP_Y = 12
const MARGIN = 6
const TIME = 380
/** کوچک‌تر از این، نوشته در گوشی خوانده نمی‌شود؛ پس بالا و پایین نقشه بیرون می‌ماند، نه این‌که ریزتر شود. */
const READABLE = 0.75
const ZOOM = [0.3, 2.5]

/** جای یک خانه: لبهٔ راستش، وسط قدش، و این‌که چقدر بیرون آمده (۰ یعنی پشت مادرش پنهان است) */
interface Spot { x: number; y: number; out: number }
interface Box { left: number; right: number; top: number; bottom: number }
interface Camera { x: number; y: number; k: number }

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const parentOf = (id: string) => (id.includes(':') ? id.split(':')[0] : 'root')

/** آیه‌هایی که خواننده در نمودار باز کرده؛ مثل پیوندِ دیده‌شده کمی فرق دارند. شماره و امتیاز عمداً ندارد. */
const SEEN = 'chart-seen'
function readSeen() {
  try {
    return new Set((localStorage.getItem(SEEN) ?? '').split(',').filter(Boolean))
  } catch {
    return new Set<string>()
  }
}
function saveSeen(seen: Set<string>) {
  try {
    localStorage.setItem(SEEN, [...seen].join(','))
  } catch {
    // حالت خصوصی مرورگر: فقط تا بسته شدن نمودار می‌ماند
  }
}

/**
 * نمودار به شکل دیاگرام: موضوع در راست، بخش‌ها هم‌عرض و همه وصل به آن، و شاخه‌های هر بخش در چپش.
 * با یک انگشت جابه‌جا و با دو انگشت (یا چرخ ماوس) بزرگ و کوچک می‌شود.
 *
 * جای خانه‌ها از اندازهٔ واقعی نوشته‌ها حساب می‌شود و خانه‌ها، خط‌ها و دوربین همه با یک حرکت جابه‌جا می‌شوند؛
 * برای همین مستقیم روی DOM نوشته می‌شوند، نه با state.
 */
export function ChartDiagram(props: {
  id: string
  chart: Chart
  /** شمارهٔ بخش باز، یا خالی؛ هر بار یکی، تا کل نقشه در صفحه بماند */
  open: string
  /** بخش و آیه‌ای که خواننده از آن آمده است */
  here: string
  at: [surah: number, ayah: number]
  onToggle: (path: string) => void
  onAyah: (ayah: ChartAyah, path: string) => void
  onClose: () => void
}) {
  const { id: chartId, chart, open, here, at, onToggle, onAyah, onClose } = props
  const box = useRef<HTMLDivElement>(null)
  const world = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLDivElement>(null)
  const nodes = useRef(new Map<string, HTMLElement>())
  const lines = useRef(new Map<string, SVGPathElement>())
  const now = useRef(new Map<string, Spot>())
  const camera = useRef<Camera>({ x: 0, y: 0, k: 1 })
  const frame = useRef(0)
  /** تا خواننده انگشتش را گذاشت، دوربین دیگر خودش حرکت نمی‌کند. */
  const held = useRef(false)
  /** خواننده خودش صفحه را جابه‌جا یا زوم کرده؛ پس بی‌دلیل به هم نمی‌خورد. */
  const own = useRef(false)
  /** شاخه‌ای که آیه‌اش پایین صفحه باز است، مثل «3:1» */
  const [shown, setShown] = useState('')
  const [seen, setSeen] = useState(() => {
    // آیه‌ای که خواننده از آن آمده هم دیده شده است.
    const all = readSeen().add(`${chartId}:${at[0]}:${at[1]}`)
    saveSeen(all)
    return all
  })

  const ayahAt = (id: string) => {
    const [s, i] = id.split(':').map(Number)
    return chart.branches[s]?.ayahs[i]
  }
  const isSeen = ([surah, n]: ChartAyah) => seen.has(`${chartId}:${surah}:${n}`)
  const isCurrent = (id: string) => {
    const a = ayahAt(id)
    return !!a && id.startsWith(`${here}:`) && a[0] === at[0] && a[1] === at[1]
  }

  const sizeOf = (id: string) => {
    const el = nodes.current.get(id)!
    return { w: el.offsetWidth, h: el.offsetHeight }
  }

  /** جای همهٔ خانه‌ها، با بخشی که الان باز است */
  function layout() {
    const spots = new Map<string, Spot>()
    const partX = -sizeOf('root').w - GAP_X
    const leafX = partX - (open ? sizeOf(open).w : 0) - GAP_X
    let y = 0
    chart.branches.forEach((b, s) => {
      const id = `${s}`
      const part = sizeOf(id)
      const leaves = b.ayahs.map((_, i) => `${s}:${i}`)
      const isOpen = open === id
      const tall = leaves.reduce((sum, leaf) => sum + sizeOf(leaf).h + GAP_Y, -GAP_Y)
      const height = isOpen ? Math.max(part.h, tall) : part.h
      const middle = y + height / 2
      spots.set(id, { x: partX, y: middle, out: 1 })
      let top = middle - tall / 2
      for (const leaf of leaves) {
        const { h } = sizeOf(leaf)
        spots.set(leaf, isOpen ? { x: leafX, y: top + h / 2, out: 1 } : { x: partX - part.w / 2, y: middle, out: 0 })
        top += h + GAP_Y
      }
      y += height + (isOpen ? GAP_Y * 2 : GAP_Y)
    })
    const last = spots.get(`${chart.branches.length - 1}`)!
    spots.set('root', { x: 0, y: (spots.get('0')!.y + last.y) / 2, out: 1 })
    return spots
  }

  const boxOf = (spots: Map<string, Spot>, ids: Iterable<string>): Box => {
    const b = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }
    for (const id of ids) {
      const s = spots.get(id)!
      if (!s.out) continue
      const { w, h } = sizeOf(id)
      b.left = Math.min(b.left, s.x - w)
      b.right = Math.max(b.right, s.x)
      b.top = Math.min(b.top, s.y - h / 2)
      b.bottom = Math.max(b.bottom, s.y + h / 2)
    }
    return b
  }

  const view = () => ({ w: box.current!.clientWidth, h: box.current!.clientHeight })
  /** دوربینی که این محدوده را وسط صفحه جا می‌دهد */
  const fit = (b: Box): Camera => {
    const { w, h } = view()
    const k = Math.min(1, (w - 2 * MARGIN) / (b.right - b.left), (h - 2 * MARGIN) / (b.bottom - b.top))
    return { k, x: w / 2 - ((b.left + b.right) / 2) * k, y: h / 2 - ((b.top + b.bottom) / 2) * k }
  }
  /** دیاگرام هیچ‌وقت کاملاً از صفحه بیرون نمی‌رود. */
  const inside = (c: Camera): Camera => {
    const { w, h } = view()
    const b = boxOf(now.current, now.current.keys())
    const keep = 90
    return {
      k: c.k,
      x: clamp(c.x, keep - b.right * c.k, w - keep - b.left * c.k),
      y: clamp(c.y, keep - b.bottom * c.k, h - keep - b.top * c.k),
    }
  }

  function draw() {
    const { x, y, k } = camera.current
    world.current!.style.transform = `translate(${x}px, ${y}px) scale(${k})`
    for (const [id, s] of now.current) {
      const el = nodes.current.get(id)!
      el.style.transform = `translate(${s.x - el.offsetWidth}px, ${s.y - el.offsetHeight / 2}px) scale(${mix(0.5, 1, s.out)})`
      el.style.opacity = `${s.out}`
      el.style.visibility = s.out < 0.02 ? 'hidden' : ''
      const line = lines.current.get(id)
      if (!line) continue
      const parent = parentOf(id)
      const p = now.current.get(parent)!
      const from = p.x - nodes.current.get(parent)!.offsetWidth
      const bend = (from + s.x) / 2
      line.setAttribute('d', `M${from} ${p.y}C${bend} ${p.y} ${bend} ${s.y} ${s.x} ${s.y}`)
      line.style.opacity = `${s.out}`
    }
  }

  /** خانه‌ها و دوربین را از جای فعلی‌شان به جای تازه می‌برد. */
  function moveTo(spots: Map<string, Spot>, to: Camera, time = TIME) {
    cancelAnimationFrame(frame.current)
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) time = 0
    const from = new Map(now.current)
    const start = { ...camera.current }
    const began = performance.now()
    held.current = false
    const step = (at: number) => {
      const t = time ? clamp((at - began) / time, 0, 1) : 1
      const ease = 1 - (1 - t) ** 3
      for (const [id, s] of spots) {
        const a = from.get(id) ?? s
        now.current.set(id, { x: mix(a.x, s.x, ease), y: mix(a.y, s.y, ease), out: mix(a.out, s.out, ease) })
      }
      if (!held.current)
        camera.current = { x: mix(start.x, to.x, ease), y: mix(start.y, to.y, ease), k: mix(start.k, to.k, ease) }
      draw()
      if (t < 1) frame.current = requestAnimationFrame(step)
    }
    if (time) frame.current = requestAnimationFrame(step)
    else step(began)
  }

  /** کل دیاگرام، اگر خوانا جا شود؛ وگرنه در کوچک‌ترین اندازهٔ خوانا، با بخش باز در وسط */
  function frameFor(spots: Map<string, Spot>) {
    const whole = boxOf(spots, spots.keys())
    const all = fit(whole)
    // کسی که نوشتهٔ درشت انتخاب کرده، در زوم کمتر هم همان نوشته را می‌خواند.
    const scale = textScale()
    if (all.k * scale >= READABLE || !open) return all
    const b = boxOf(spots, [...spots.keys()].filter((n) => n === open || n.startsWith(`${open}:`)))
    // جای لمس هم نباید خیلی کوچک شود، حتی با نوشتهٔ درشت.
    const k = Math.max(READABLE / scale, 0.7)
    const { w, h } = view()
    // تا جا هست خود موضوع هم پیدا می‌ماند، چون لمسش کل نقشه را برمی‌گرداند.
    const across = (whole.right - whole.left) * k <= w ? whole : b
    return { k, x: w / 2 - ((across.left + across.right) / 2) * k, y: h / 2 - spots.get(open)!.y * k }
  }

  useLayoutEffect(() => {
    const spots = layout()
    if (!now.current.size) {
      // بار اول همه از خود موضوع بیرون می‌آیند.
      const root = spots.get('root')!
      for (const id of spots.keys()) now.current.set(id, { x: root.x, y: root.y, out: id === 'root' ? 1 : 0 })
      camera.current = frameFor(spots)
      draw()
    }
    moveTo(spots, frameFor(spots))
  }, [open])

  // با چرخش گوشی یا رسیدن قلم، اندازه‌ها عوض می‌شود.
  const refit = useRef(() => {})
  refit.current = () => {
    const spots = layout()
    moveTo(spots, frameFor(spots), 0)
    if (shown) reveal(shown)
  }
  useEffect(() => {
    let first = true
    const sizes = new ResizeObserver(() => {
      if (!first) refit.current()
      first = false
    })
    sizes.observe(box.current!)
    sizes.observe(nodes.current.get('root')!)
    return () => {
      sizes.disconnect()
      cancelAnimationFrame(frame.current)
    }
  }, [])

  /** اگر خانه بیرون صفحه یا زیر کارت آیه است، صفحه آن‌قدر جابه‌جا می‌شود که دیده شود. */
  function reveal(id: string) {
    const spots = layout()
    const { x, y, k } = camera.current
    const b = boxOf(spots, [id])
    const { w, h } = view()
    const low = h - (card.current?.offsetHeight ?? 0)
    const shift = (from: number, to: number, end: number) =>
      from < MARGIN ? MARGIN - from : to > end - MARGIN ? end - MARGIN - to : 0
    const dx = shift(b.left * k + x, b.right * k + x, w)
    const dy = shift(b.top * k + y, b.bottom * k + y, low)
    if (dx || dy) moveTo(spots, { x: x + dx, y: y + dy, k })
  }
  useEffect(() => {
    if (shown) return reveal(shown)
    // کارت بسته شد: نقشه به جای قبلش برمی‌گردد.
    if (!own.current) {
      const spots = layout()
      moveTo(spots, frameFor(spots))
    }
  }, [shown])

  function show(id: string) {
    setShown(id)
    const a = ayahAt(id)
    if (!a || isSeen(a)) return
    const next = new Set(seen).add(`${chartId}:${a[0]}:${a[1]}`)
    setSeen(next)
    saveSeen(next)
  }

  // Escape اول کارت آیه را می‌بندد، بعد نمودار را.
  useEffect(() => {
    if (!shown) return
    const dialog = box.current!.closest('dialog')!
    const cancel = (e: Event) => {
      if (!e.cancelable) return
      e.preventDefault()
      e.stopImmediatePropagation()
      setShown('')
    }
    dialog.addEventListener('cancel', cancel, true)
    return () => dialog.removeEventListener('cancel', cancel, true)
  }, [shown])

  // لمس: یک انگشت جابه‌جا می‌کند و دو انگشت بزرگ و کوچک.
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const travel = useRef(0)
  /** نقطهٔ وسط انگشت‌ها و فاصله‌شان از هم */
  const grip = () => {
    const [a, b = a] = [...fingers.current.values()]
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) }
  }
  const zoomAt = (x: number, y: number, dx: number, dy: number, by: number) => {
    const c = camera.current
    const k = clamp(c.k * by, ZOOM[0], ZOOM[1])
    camera.current = inside({ k, x: x + dx - ((x - c.x) * k) / c.k, y: y + dy - ((y - c.y) * k) / c.k })
    draw()
  }
  const point = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const down = (e: PointerEvent) => {
    if (card.current?.contains(e.target as Node) || fingers.current.size === 2) return
    if (!fingers.current.size) travel.current = 0
    fingers.current.set(e.pointerId, point(e))
  }
  const move = (e: PointerEvent) => {
    if (!fingers.current.has(e.pointerId)) return
    const before = grip()
    const old = fingers.current.get(e.pointerId)!
    const p = point(e)
    fingers.current.set(e.pointerId, p)
    travel.current += Math.hypot(p.x - old.x, p.y - old.y)
    // لرزش کوچک انگشت هنگام لمس، جابه‌جایی نیست.
    if (fingers.current.size < 2 && travel.current < 8) return
    held.current = own.current = true
    // از این‌جا به بعد لمسِ دکمه حساب نمی‌شود.
    box.current!.setPointerCapture(e.pointerId)
    const after = grip()
    zoomAt(before.x, before.y, after.x - before.x, after.y - before.y, before.far && after.far ? after.far / before.far : 1)
  }
  const up = (e: PointerEvent) => {
    fingers.current.delete(e.pointerId)
  }
  useEffect(() => {
    const el = box.current!
    // چرخ ماوس فقط با شنوندهٔ غیر passive جلوی حرکت خود صفحه را می‌گیرد.
    const wheel = (e: WheelEvent) => {
      if (card.current?.contains(e.target as Node)) return
      e.preventDefault()
      held.current = own.current = true
      const p = point(e)
      zoomAt(p.x, p.y, 0, 0, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)))
    }
    el.addEventListener('wheel', wheel, { passive: false })
    return () => el.removeEventListener('wheel', wheel)
  }, [])

  const keep = <T extends Element>(map: Map<string, T>, id: string) => (el: T | null) => {
    if (el) map.set(id, el)
    else map.delete(id)
  }
  /** با کلید Tab هم خانهٔ بیرون صفحه جلو می‌آید. */
  const focused = (id: string) => ({
    onFocus: (e: { currentTarget: Element }) => {
      if (e.currentTarget.matches(':focus-visible')) reveal(id)
    },
  })

  const ayah = ayahAt(shown)
  return (
    <div
      className="map"
      ref={box}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onClickCapture={(e) => {
        // detail صفر یعنی کلیک از صفحه‌کلید است، نه پایان جابه‌جایی.
        if (e.detail && travel.current >= 8 && !card.current?.contains(e.target as Node)) e.stopPropagation()
      }}
      onClick={(e) => {
        // لمس جای خالی کارت آیه را می‌بندد.
        if (!(e.target as Element).closest('button, .map-card')) setShown('')
      }}
    >
      <div className="map-world" ref={world}>
        <svg width="1" height="1" aria-hidden="true">
          {chart.branches.map((b, s) => (
            <g key={s} className={open === `${s}` ? 'open' : undefined}>
              <path ref={keep(lines.current, `${s}`)} />
              {b.ayahs.map((a, i) => (
                <path key={i} className={isSeen(a) ? 'seen' : undefined} ref={keep(lines.current, `${s}:${i}`)} />
              ))}
            </g>
          ))}
        </svg>
        <button
          type="button"
          className="map-root"
          ref={keep(nodes.current, 'root')}
          aria-label={`${chart.title}، نمایش کل نمودار`}
          {...focused('root')}
          onClick={() => {
            own.current = false
            const spots = layout()
            moveTo(spots, fit(boxOf(spots, spots.keys())))
          }}
        >
          {chart.title}
        </button>
        {chart.branches.map((b, s) => {
          const id = `${s}`
          const isOpen = open === id
          return [
            <button
              key={id}
              type="button"
              className={id === here ? 'map-part here' : 'map-part'}
              ref={keep(nodes.current, id)}
              aria-expanded={isOpen}
              {...focused(id)}
              onClick={() => {
                own.current = false
                zoomSound(!isOpen)
                setShown('')
                onToggle(id)
              }}
            >
              {b.title}
              <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
                <path d="M3 8h10" />
                <path className="plus" d="M8 3v10" />
              </svg>
            </button>,
            ...b.ayahs.map((a, i) => {
              const [, , , , name, action] = a
              const leaf = `${s}:${i}`
              return (
                <button
                  key={leaf}
                  type="button"
                  className={isSeen(a) ? 'map-node seen' : 'map-node'}
                  ref={keep(nodes.current, leaf)}
                  inert={!isOpen}
                  aria-expanded={shown === leaf}
                  aria-current={isCurrent(leaf) || undefined}
                  {...focused(leaf)}
                  onClick={() => (shown === leaf ? setShown('') : show(leaf))}
                >
                  {action && <small>{name}: </small>}
                  <b>{action ?? name}</b>
                </button>
              )
            }),
          ]
        })}
      </div>
      {/* صفحه‌خوان فقط تغییرِ چیزی را می‌خواند که از قبل در صفحه بوده است؛ پس این از خود کارت جداست. */}
      <p className="only-heard" aria-live="polite">
        {ayah && `${surahs[ayah[0] - 1].name}، ${fa(ayah[1])}. ${ayah[3]}`}
      </p>
      {ayah && (
        <div className="map-card" ref={card} key={shown}>
          {/* کل کارت دکمه است تا «رفتن به آیه» ردیف جدایی نگیرد. */}
          <button
            type="button"
            title="رفتن به آیه"
            onClick={() => (isCurrent(shown) ? onClose() : onAyah(ayah, shown.split(':')[0]))}
          >
            <span className="only-heard">رفتن به آیه: </span>
            <span className="map-at">
              {surahs[ayah[0] - 1].name}، {fa(ayah[1])}
              {isCurrent(shown) && <small> · همین آیه</small>}
            </span>
            {ayah[3]}
            <svg viewBox="0 0 16 16" width="22" height="22" aria-hidden="true">
              <path d="m10 3-5 5 5 5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </button>
        </div>
      )}
    </div>
  )
}
