// باز شدن برنامه بدون اینترنت. vite.config.ts هنگام build سه مقدار زیر را پر می‌کند و sw.js را می‌سازد.
const VERSION = '__VERSION__'
/** چیزهایی که برای باز شدن برنامه لازم است؛ همان اول ذخیره می‌شود. */
const SHELL = __SHELL__
/** متن سوره‌ها، معنی‌ها، توضیح‌ها و فهرست جست‌وجو */
const REST = __REST__

// روی یک نشانی (مثل github.io) شاید برنامه‌های دیگر هم باشند؛ فقط به ذخیره‌های خودمان دست می‌زنیم.
const PREFIX = 'yusr-'
const CACHE = PREFIX + VERSION
const HOME = new URL('./', self.registration.scope).href

const saved = (request) => caches.match(request, { ignoreVary: true })

addEventListener('install', (event) => {
  const prepare = async () => {
    const cache = await caches.open(CACHE)
    // نام هر پرونده با محتوایش عوض می‌شود؛ پس آنچه از نسخهٔ قبل مانده دوباره دانلود نمی‌شود.
    const keep = async (file, needed) => {
      const old = await saved(file)
      if (old) return cache.put(file, old)
      if (needed) return cache.add(file)
    }
    await Promise.all([
      cache.add(new Request(HOME, { cache: 'no-cache' })),
      ...SHELL.map((file) => keep(file, true)),
      ...REST.map((file) => keep(file, false)),
    ])
    await skipWaiting()
  }
  event.waitUntil(prepare())
})

addEventListener('activate', (event) => {
  const tidy = async () => {
    // نسخهٔ قبلی یک دور می‌ماند، چون شاید صفحه‌ای که هنوز باز است از آن بخواند.
    const ours = (await caches.keys()).filter((name) => name.startsWith(PREFIX) && name !== CACHE)
    await Promise.all(ours.slice(0, -1).map((name) => caches.delete(name)))
    await clients.claim()
  }
  event.waitUntil(tidy())
})

addEventListener('fetch', (event) => {
  const { request } = event
  const url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(HOME)) return
  if (request.mode === 'navigate') {
    // صفحه همیشه فوری از ذخیره باز می‌شود؛ نسخهٔ تازه پشت صحنه می‌آید و src/offline.ts سر فرصت صفحه را عوض می‌کند.
    if (url.origin + url.pathname !== HOME) return
    event.respondWith(caches.open(CACHE).then((cache) => cache.match(HOME)).then((page) => page ?? fetch(request)))
  } else if (url.href.startsWith(HOME + 'assets/')) {
    const answer = async () => {
      const old = await saved(request)
      if (old) return old
      const fresh = await fetch(request)
      if (fresh.ok) {
        const copy = fresh.clone()
        // پر بودن حافظه نباید جلوی خواندن را بگیرد.
        event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)).catch(() => {}))
      }
      return fresh
    }
    event.respondWith(answer())
  }
})

/** بقیهٔ قرآن را چندتاچندتا ذخیره می‌کند؛ اگر نیمه‌کاره بماند، دفعهٔ بعد ادامه می‌دهد. */
let filling
const PATIENCE = 120_000
async function fill() {
  const cache = await caches.open(CACHE)
  const findMissing = async () => {
    const have = new Set((await cache.keys()).map((request) => request.url))
    return REST.filter((file) => !have.has(new URL(file, HOME).href))
  }
  let missing = await findMissing()
  // پیشرفت واقعی برای نوار نصب (src/InstallOffer.tsx): چند پرونده از کل ذخیره شده است.
  const total = REST.length
  let done = total - missing.length
  let told = -1
  const tell = async (over) => {
    const percent = Math.floor((done / total) * 100)
    if (percent === told && !over) return
    told = percent
    for (const page of await clients.matchAll({ includeUncontrolled: true })) page.postMessage({ type: 'saving', percent, over })
  }
  await tell(false)
  // یک دانلود ناموفق نباید بقیه را نگه دارد؛ جامانده‌ها دوباره امتحان می‌شوند، تا وقتی که دست‌کم یکی‌شان برسد.
  for (let before = Infinity; missing.length && missing.length < before; missing = await findMissing()) {
    before = missing.length
    const worker = async () => {
      for (let file; (file = missing.shift()); ) {
        // دانلودی که گیر کرده رها می‌شود، وگرنه بقیه پشت آن می‌مانند.
        const request = new Request(file, { signal: AbortSignal.timeout?.(PATIENCE) })
        try {
          await cache.add(request)
          done++
          await tell(false)
        } catch (e) {
          // حافظهٔ گوشی پر است؛ ادامه دادن فقط اینترنت کاربر را مصرف می‌کند.
          if (e.name === 'QuotaExceededError') missing.length = 0
        }
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()])
  }
  await tell(true)
}
addEventListener('message', (event) => {
  if (event.data !== 'save-all') return
  filling ??= fill().catch(() => {}).finally(() => (filling = undefined))
  event.waitUntil(filling)
})
