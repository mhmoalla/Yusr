/**
 * آمار و رتبه‌بندی خوانندگان قرآن یُسر؛ در Google Apps Script اجرا می‌شود و داده‌ها در همان Google Sheet می‌ماند.
 * راه‌اندازی در README، بخش «آمار و رتبه‌بندی».
 *
 * برگهٔ readers: هر ردیف یک خواننده؛ شمارهٔ خواننده همان شمارهٔ ردیف است، پس ردیف‌ها نباید جابه‌جا یا پاک شوند.
 * برگهٔ days: خواندن یک خواننده در یک روز، [روز، شماره، صفحه، آیه]. روز عدد است (20261228) تا Sheet آن را به تاریخ تبدیل نکند.
 * هر بار که کسی بیشتر بخواند ردیف تازه‌ای می‌آید و از ردیف‌های یک نفر در یک روز، بیشترین حساب است.
 *
 * هیچ‌جا قفل نیست: appendRow خودش هم‌زمان‌ها را پشت هم می‌نویسد. با قفل، وقتی چند نفر با هم می‌آمدند
 * هر کس منتظر نفر جلویی می‌ماند و صفحه خیلی کند می‌شد.
 *
 * دسترسی فقط به همین یک Sheet گرفته می‌شود:
 * @OnlyCurrentDoc
 */

const MAX_PAGES = 604 // بیشتر از یک ختم در روز پذیرفته نمی‌شود
const MAX_AYAHS = 6236
const LATE_DAYS = 14 // آنچه بی‌اینترنت خوانده شده تا این مدت بعد هم پذیرفته می‌شود
const TOP = 10
const TOP_AYAHS = 5
const CACHE_SECONDS = 60
const KEEP_SECONDS = 21600 // بیشترین زمانی که حافظهٔ موقت Google نگه می‌دارد
const RECENT_DAYS = 16 // این هفته، هفتهٔ پیش و نمودار ۱۴ روزه؛ ردیف‌های قدیمی‌تر خوانده نمی‌شوند


function doGet() {
  return reply({ stats: publicStats(board()) })
}

/** بدنه: { id, days: [[روز، صفحه، آیه]], stats: true اگر آمار را هم بخواهد } */
function doPost(e) {
  let body
  try {
    body = JSON.parse(e.postData.contents)
  } catch (error) {
    return reply({ error: 'bad-json' })
  }
  const id = String(body.id)
  if (!/^y[0-9a-f]{32}$/.test(id)) return reply({ error: 'bad-id' })

  const days = (Array.isArray(body.days) ? body.days : []).slice(0, LATE_DAYS + 2).filter(validDay)
  const reader = days.length ? save(id, days) : { n: readerNumber(id), mine: keptDays(id) }
  if (!body.stats) return reply({ ok: true })
  const all = withMine(board(), reader)
  return reply({ ok: true, stats: publicStats(all), me: placeOf(reader.n, all) })
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)
}

// ——— روزها، به وقت تهران ———

const DAY = 86400000
const toNumber = (time) => Number(new Date(time).toISOString().slice(0, 10).replace(/-/g, ''))
const toTime = (day) => Date.UTC(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100)
const todayTime = () => toTime(toNumber(Date.now() + 3.5 * 3600000))
/** شنبهٔ همان هفته */
const weekStart = (time) => time - ((new Date(time).getUTCDay() + 1) % 7) * DAY

function validDay(item) {
  if (!Array.isArray(item) || item.length !== 3 || !item.every((n) => typeof n === 'number' && isFinite(n) && n >= 0)) return false
  const time = toTime(item[0])
  // ساعت گوشی شاید کمی جلو باشد؛ یک روز آینده پذیرفته می‌شود.
  return toNumber(time) === item[0] && time <= todayTime() + DAY && time >= todayTime() - LATE_DAYS * DAY
}

// ——— ذخیره ———

function sheet(name, head) {
  const book = SpreadsheetApp.getActiveSpreadsheet()
  let found = book.getSheetByName(name)
  if (!found) {
    found = book.insertSheet(name)
    found.appendRow(head)
  }
  return found
}
const readersSheet = () => sheet('readers', ['id', 'joined'])
const daysSheet = () => sheet('days', ['day', 'reader', 'pages', 'ayahs'])

/** همهٔ ردیف‌ها، بی سرستون */
function rows(from, columns) {
  const count = from.getLastRow() - 1
  return count > 0 ? from.getRange(2, 1, count, columns).getValues() : []
}

/** ردیف‌های روزهای اخیر. جای شروعشان چند ساعت به یاد می‌ماند تا با بزرگ شدن برگه، خواندن کند نشود. */
function recentRows() {
  const days = daysSheet()
  const last = days.getLastRow()
  if (last < 2) return []
  const cache = CacheService.getScriptCache()
  const today = todayTime()
  const key = 'from-' + toNumber(today)
  let from = Number(cache.get(key))
  if (!from) {
    const oldest = toNumber(today - RECENT_DAYS * DAY)
    const first = days.getRange(2, 1, last - 1, 1).getValues().findIndex((row) => row[0] >= oldest)
    from = first < 0 ? last + 1 : first + 2
    cache.put(key, String(from), KEEP_SECONDS)
  }
  return from > last ? [] : days.getRange(from, 1, last - from + 1, 4).getValues()
}

/** شمارهٔ خواننده، یا صفر اگر هنوز ثبت نشده است */
function readerNumber(id) {
  const cache = CacheService.getScriptCache()
  const known = Number(cache.get(id))
  if (known) return known
  const n = rows(readersSheet(), 1).findIndex((row) => row[0] === id) + 1
  if (n) cache.put(id, String(n), KEEP_SECONDS)
  return n
}

const daysKey = (id) => id + '-days'
/** آنچه از این خواننده در روزهای اخیر ثبت شده، اگر در حافظهٔ موقت باشد: { روز: [صفحه، آیه] } */
const keptDays = (id) => JSON.parse(CacheService.getScriptCache().get(daysKey(id)) || 'null')

function save(id, items) {
  let n = readerNumber(id)
  let mine = n ? keptDays(id) : {}
  if (!n) {
    readersSheet().appendRow([id, toNumber(todayTime())])
    SpreadsheetApp.flush()
    // شماره از جای واقعی ردیف خوانده می‌شود؛ شاید هم‌زمان کس دیگری هم اضافه شده باشد.
    n = readerNumber(id)
    if (!n) throw new Error('reader row not found')
  }
  if (!mine) {
    mine = {}
    for (const [day, reader, p, a] of recentRows()) if (reader === n) mine[day] = most(mine[day], p, a)
  }
  const days = daysSheet()
  for (const [day, pages, ayahs] of items) {
    const old = mine[day]
    const now = most(old, Math.min(MAX_PAGES, round(pages)), Math.min(MAX_AYAHS, Math.round(ayahs)))
    // گوشی جمع همان روز را می‌فرستد؛ رسیدن دوبارهٔ یک پیام چیزی را عوض نمی‌کند.
    if (old && now[0] === old[0] && now[1] === old[1]) continue
    days.appendRow([day, n, now[0], now[1]])
    mine[day] = now
  }
  CacheService.getScriptCache().put(daysKey(id), JSON.stringify(mine), KEEP_SECONDS)
  return { n, mine }
}

const most = (old, pages, ayahs) => (old ? [Math.max(old[0], pages), Math.max(old[1], ayahs)] : [pages, ayahs])

// ——— آمار ———

/** نام در حافظهٔ موقت؛ با عوض شدن شکل آمار عوضش کن تا نسخهٔ قبلی خوانده نشود. */
const BOARD = 'board-3'

const round = (n) => Math.round(n * 100) / 100

const byMost = (a, b) => b[1] - a[1] || a[0] - b[0]

/**
 * همهٔ آمار، همراه رتبهٔ همه؛ یک دقیقه نگه داشته می‌شود و همه همان را می‌گیرند.
 * رتبه‌بندی برنامه با آیه است: ayahs آیه‌های این هفته، [شمارهٔ خواننده، آیه]، بیشترین اول.
 * week، all، champion، pages و weekReaders فقط برای نسخهٔ اول برنامه مانده که شاید هنوز روی گوشی‌ای باز باشد.
 */
function board() {
  const cache = CacheService.getScriptCache()
  const kept = cache.get(BOARD)
  if (kept) return JSON.parse(kept)

  const today = todayTime()
  const thisWeek = weekStart(today)
  const lastWeek = thisWeek - 7 * DAY
  const sums = { all: {}, week: {}, before: {}, ayahs: {}, ayahsBefore: {} }
  const active = {}
  const chart = {}
  for (let i = 13; i >= 0; i--) chart[toNumber(today - i * DAY)] = 0
  const read = {}
  for (const [day, n, p, a] of recentRows()) {
    const ofDay = (read[day] = read[day] || {})
    ofDay[n] = most(ofDay[n], p, a)
  }
  let pages = 0
  for (const day of Object.keys(read)) {
    const time = toTime(Number(day))
    const readers = Object.keys(read[day])
    if (day in chart) chart[day] = readers.length
    for (const n of readers) {
      const [p, a] = read[day][n]
      pages += p
      const add = (sum, amount) => amount > 0 && (sum[n] = (sum[n] || 0) + amount)
      add(sums.all, p)
      if (time >= thisWeek) {
        active[n] = true
        add(sums.week, p)
        add(sums.ayahs, a)
      } else if (time >= lastWeek) {
        add(sums.before, p)
        add(sums.ayahsBefore, a)
      }
    }
  }
  const sorted = (sum) => Object.keys(sum).map((n) => [Number(n), round(sum[n])]).sort(byMost)
  const top = (sum) => sorted(sum).slice(0, TOP).map(([n, p], _, list) => [rankOf(list, p), n, p])
  const before = sorted(sums.ayahsBefore)
  const result = {
    readers: Math.max(0, readersSheet().getLastRow() - 1),
    pages: round(pages),
    weekReaders: Object.keys(active).length,
    chart: Object.keys(chart).map((day) => [Number(day), chart[day]]),
    champion: sorted(sums.before)[0] || null,
    week: top(sums.week),
    all: top(sums.all),
    ayahs: sorted(sums.ayahs),
    lastTop: before.length ? before[0][1] : null,
    lastFirst: before.filter((row) => row[1] === before[0][1]).map((row) => row[0]),
  }
  try {
    cache.put(BOARD, JSON.stringify(result), CACHE_SECONDS)
  } catch (error) {
    // خواننده‌های این هفته آن‌قدر زیاد شده‌اند (حدود ده هزار) که جا نمی‌شود؛ هر بار از نو حساب می‌شود.
  }
  return result
}

/** آمار مشترک شاید یک دقیقه عقب باشد؛ هر کس باید دست‌کم خواندن همین الان خودش را در آن ببیند. */
function withMine(all, { n, mine }) {
  if (!n || !mine) return all
  const today = todayTime()
  const visits = all.chart[all.chart.length - 1]
  if (mine[toNumber(today)]) visits[1] = Math.max(1, visits[1])
  all.readers = Math.max(all.readers, n)
  const sum = Object.keys(mine).reduce((sum, day) => sum + (toTime(Number(day)) >= weekStart(today) ? mine[day][1] : 0), 0)
  const at = all.ayahs.findIndex((row) => row[0] === n)
  if (sum > (at < 0 ? 0 : all.ayahs[at][1])) {
    if (at >= 0) all.ayahs.splice(at, 1)
    all.ayahs.push([n, sum])
    all.ayahs.sort(byMost)
  }
  return all
}

/** رتبهٔ هر کس، یکی بیشتر از تعداد کسانی است که از او جلوترند؛ مساوی‌ها یک رتبه دارند. */
const rankOf = (list, pages) => list.filter((row) => row[1] > pages).length + 1

function publicStats(all) {
  const { ayahs } = all
  return {
    readers: all.readers,
    pages: all.pages,
    weekReaders: all.weekReaders,
    chart: all.chart,
    champion: all.champion,
    week: all.week,
    all: all.all,
    top: ayahs.slice(0, TOP_AYAHS).map((row) => [rankOf(ayahs, row[1]), row[1]]),
    readersNow: ayahs.length,
    lastTop: all.lastTop,
  }
}

function placeOf(n, all) {
  if (!n) return null
  const { ayahs } = all
  const mine = ayahs.find((row) => row[0] === n)
  const ahead = mine ? ayahs.filter((row) => row[1] > mine[1]) : []
  return {
    n,
    // نسخهٔ اول برنامه این دو را می‌خواند.
    week: null,
    all: null,
    ayah: mine
      ? {
          rank: ahead.length + 1,
          of: ayahs.length,
          ayahs: mine[1],
          gap: ahead.length ? ahead[ahead.length - 1][1] - mine[1] : 0,
          ties: ayahs.filter((row) => row[1] === mine[1]).length - 1,
        }
      : null,
    wasFirst: all.lastFirst.includes(n),
  }
}
