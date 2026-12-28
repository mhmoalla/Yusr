/**
 * صدای کوتاه لمس در صفحهٔ اول و فهرست‌ها. صفحهٔ آیه عمداً بی‌صداست.
 * صدا همین‌جا ساخته می‌شود، نه از پروندهٔ صوتی؛ پس بدون اینترنت هم هست. به خواست کاربر همه‌جا همین یک تقّهٔ چوب است.
 */

/** جاهایی که لمسشان صدا دارد. خود دکمهٔ منو و رنگ صدا دارد، ولی به خواست کاربر گزینه‌های داخلشان (.themes) نه. */
const TOUCHED = '.home button:not(.themes button), .marks button, .about-parts button, .about-read'

const VOLUME = 0.3
/** بعد از این مدت بی‌صدایی، بلندگوی گوشی آزاد می‌شود تا باتری مصرف نکند. */
const REST = 3000

let on = true
try {
  on = localStorage.getItem('touch-sound') !== 'off'
} catch {
  // حالت خصوصی مرورگر: همان روشن
}

export const touchSoundOn = () => on

export function setTouchSound(value: boolean) {
  on = value
  try {
    localStorage.setItem('touch-sound', on ? 'on' : 'off')
  } catch {
    // حالت خصوصی مرورگر: فقط تا بسته‌شدن صفحه می‌ماند
  }
}

let ctx: AudioContext | undefined
let knock: AudioBuffer
let rest = 0

/** تقّهٔ چوب: دو لرزش که در چند هزارم ثانیه می‌میرند. بلندترین نقطه‌اش ۱ است. */
function makeKnock(ctx: AudioContext) {
  const buffer = ctx.createBuffer(1, Math.ceil(0.07 * ctx.sampleRate), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate
    const wave = (hz: number, fade: number) => Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / fade)
    // شروع و پایان نرم، تا بریده شدن صدا تق نکند.
    const edges = Math.min(1, t / 0.0015, (0.07 - t) / 0.01)
    data[i] = edges * (wave(620, 0.012) + 0.45 * wave(1480, 0.005))
    peak = Math.max(peak, Math.abs(data[i]))
  }
  for (let i = 0; i < data.length; i++) data[i] /= peak
  return buffer
}

function play() {
  if (!ctx) {
    if (!('AudioContext' in window)) return
    ctx = new AudioContext()
    knock = makeKnock(ctx)
  }
  const audio = ctx
  const start = () => {
    const source = audio.createBufferSource()
    source.buffer = knock
    // هر بار کمی فرق دارد تا لمس‌های پشت سر هم ماشینی نباشد.
    source.playbackRate.value = 0.94 + Math.random() * 0.12
    const gain = audio.createGain()
    gain.gain.value = VOLUME
    source.connect(gain).connect(audio.destination)
    source.start()
  }
  if (audio.state === 'running') start()
  else audio.resume().then(start, () => {})
  clearTimeout(rest)
  rest = window.setTimeout(() => audio.suspend().catch(() => {}), REST)
}

/** با click، نه با اول لمس: کسی که فهرست را بالا و پایین می‌برد نباید صدا بشنود. */
export function listenToTouch() {
  document.addEventListener(
    'click',
    (e) => {
      if (on && e.target instanceof Element && e.target.closest(TOUCHED)) play()
    },
    // پیش از خود برنامه، چون لمس ممکن است دکمه را از صفحه بردارد.
    true,
  )
}
