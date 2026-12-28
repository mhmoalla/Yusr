/**
 * صدای کوتاه لمس در صفحهٔ اول و فهرست‌ها. صفحهٔ آیه عمداً بی‌صداست.
 * صداها همین‌جا ساخته می‌شوند، نه از پروندهٔ صوتی؛ پس بدون اینترنت هم هستند. هر دو تقّهٔ چوب‌اند، نه نُت موسیقی. صدای ورق کاغذ را کاربر نپسندید.
 */

/** جاهایی که لمسشان صدا دارد */
const TOUCHED = '.home button, .marks button, .about-parts button, .about-read'
/** از میان آن‌ها، چیزهایی که متن را باز می‌کنند: تقّه‌ای بم‌تر و گرم‌تر */
const OPENS = '.surahs button, .resume, .matches button:not(.more-results), .mark-open, .about-parts button, .about-read'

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
  if (on) play('tap')
  try {
    localStorage.setItem('touch-sound', on ? 'on' : 'off')
  } catch {
    // حالت خصوصی مرورگر: فقط تا بسته‌شدن صفحه می‌ماند
  }
}

type Sound = 'tap' | 'open'
let ctx: AudioContext | undefined
let sounds: Record<Sound, AudioBuffer>
let rest = 0

/** seconds ثانیه صدا از روی at(زمان)؛ بلندترین نقطه‌اش همیشه ۱ است. */
function make(ctx: AudioContext, seconds: number, at: (t: number) => number) {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < data.length; i++) {
    // پایان نرم، تا بریده شدن صدا تق نکند.
    data[i] = at(i / ctx.sampleRate) * Math.min(1, (data.length - i) / (0.01 * ctx.sampleRate))
    peak = Math.max(peak, Math.abs(data[i]))
  }
  for (let i = 0; i < data.length; i++) data[i] /= peak
  return buffer
}

/** تقّهٔ چوب: دو لرزش که زود می‌میرند. hz زیر و بمی و fade ماندگاری لرزش اصلی است. */
const makeKnock = (ctx: AudioContext, seconds: number, hz: number, fade: number) =>
  make(ctx, seconds, (t) => {
    const wave = (hz: number, fade: number) => Math.sin(2 * Math.PI * hz * t) * Math.exp(-t / fade)
    return Math.min(1, t / 0.0015) * (wave(hz, fade) + 0.45 * wave(hz * 2.4, fade * 0.4))
  })

function play(sound: Sound) {
  if (!ctx) {
    if (!('AudioContext' in window)) return
    ctx = new AudioContext()
    sounds = { tap: makeKnock(ctx, 0.07, 620, 0.012), open: makeKnock(ctx, 0.14, 430, 0.028) }
  }
  const audio = ctx
  const start = () => {
    const source = audio.createBufferSource()
    source.buffer = sounds[sound]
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
      const button = on && e.target instanceof Element && e.target.closest(TOUCHED)
      if (button) play(button.matches(OPENS) ? 'open' : 'tap')
    },
    // پیش از خود برنامه، چون لمس ممکن است دکمه را از صفحه بردارد.
    true,
  )
}
