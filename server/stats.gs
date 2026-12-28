/**
 * آمار و رتبه‌بندی خوانندگان قرآن یُسر؛ در Google Apps Script اجرا می‌شود و داده‌ها در همان Google Sheet می‌ماند.
 * راه‌اندازی در README، بخش «آمار و رتبه‌بندی».
 *
 * برگهٔ readers: هر ردیف یک خواننده؛ شمارهٔ خواننده همان شمارهٔ ردیف است، پس ردیف‌ها نباید جابه‌جا یا پاک شوند.
 * برگهٔ days: هر ردیف یک خواننده در یک روز. روز عدد است (20261228) تا Sheet آن را به تاریخ تبدیل نکند.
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
  if (days.length) {
    const lock = LockService.getScriptLock()
    if (!lock.tryLock(15000)) return reply({ error: 'busy' })
    try {
      save(readerNumber(id, true), days)
      SpreadsheetApp.flush()
      // کسی که آمار را خواسته باید خواندن همین الانش را در آن ببیند.
      if (body.stats) CacheService.getScriptCache().remove(BOARD)
    } finally {
      lock.releaseLock()
    }
  }
  if (!body.stats) return reply({ ok: true })
  const all = board()
  return reply({ ok: true, stats: publicStats(all), me: placeOf(readerNumber(id, false), all) })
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

function readerNumber(id, create) {
  const cache = CacheService.getScriptCache()
  const known = Number(cache.get(id))
  if (known) return known
  const readers = readersSheet()
  let n = rows(readers, 1).findIndex((row) => row[0] === id) + 1
  if (!n) {
    if (!create) return 0
    readers.appendRow([id, toNumber(todayTime())])
    n = readers.getLastRow() - 1
  }
  cache.put(id, String(n), 21600)
  return n
}

function save(n, items) {
  const days = daysSheet()
  const old = rows(days, 4)
  for (const [day, pages, ayahs] of items) {
    const p = Math.min(MAX_PAGES, Math.round(pages * 100) / 100)
    const a = Math.min(MAX_AYAHS, Math.round(ayahs))
    const at = old.findIndex((row) => row[0] === day && row[1] === n)
    // گوشی جمع همان روز را می‌فرستد؛ رسیدن دوبارهٔ یک پیام چیزی را دو بار حساب نمی‌کند.
    if (at < 0) {
      days.appendRow([day, n, p, a])
      old.push([day, n, p, a])
    } else if (p > old[at][2] || a > old[at][3]) {
      days.getRange(at + 2, 3, 1, 2).setValues([[Math.max(p, old[at][2]), Math.max(a, old[at][3])]])
    }
  }
}

// ——— آمار ———

/** نام در حافظهٔ موقت؛ با عوض شدن شکل آمار عوضش کن تا نسخهٔ قبلی خوانده نشود. */
const BOARD = 'board-2'

const round = (n) => Math.round(n * 100) / 100

/**
 * همهٔ آمار، همراه رتبهٔ همه؛ یک دقیقه نگه داشته می‌شود.
 * رتبه‌بندی برنامه با آیه است: ayahs و ayahsBefore (هفتهٔ پیش)، هر کدام [شمارهٔ خواننده، آیه]، بیشترین اول.
 * week، all، champion و weekReaders با صفحه است و فقط برای نسخهٔ اول برنامه مانده که شاید هنوز روی گوشی‌ای باز باشد.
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
  let pages = 0
  for (const [day, n, p, a] of rows(daysSheet(), 4)) {
    const time = toTime(day)
    pages += p
    if (day in chart) chart[day]++
    if (time >= thisWeek) active[n] = true
    const add = (sum, amount) => amount > 0 && (sum[n] = (sum[n] || 0) + amount)
    add(sums.all, p)
    if (time >= thisWeek) {
      add(sums.week, p)
      add(sums.ayahs, a)
    } else if (time >= lastWeek) {
      add(sums.before, p)
      add(sums.ayahsBefore, a)
    }
  }
  const sorted = (sum) =>
    Object.keys(sum).map((n) => [Number(n), round(sum[n])]).sort((a, b) => b[1] - a[1] || a[0] - b[0])
  const result = {
    readers: Math.max(0, readersSheet().getLastRow() - 1),
    pages: round(pages),
    weekReaders: Object.keys(active).length,
    chart: Object.keys(chart).map((day) => [Number(day), chart[day]]),
    champion: sorted(sums.before)[0] || null,
    week: sorted(sums.week),
    all: sorted(sums.all),
    ayahs: sorted(sums.ayahs),
    ayahsBefore: sorted(sums.ayahsBefore),
  }
  try {
    cache.put(BOARD, JSON.stringify(result), CACHE_SECONDS)
  } catch (error) {
    // خواننده‌ها آن‌قدر زیاد شده‌اند که در حافظهٔ موقت جا نمی‌شود؛ هر بار از نو حساب می‌شود.
  }
  return result
}

/** رتبهٔ هر کس، یکی بیشتر از تعداد کسانی است که از او جلوترند؛ مساوی‌ها یک رتبه دارند. */
const rankOf = (list, pages) => list.filter((row) => row[1] > pages).length + 1

function publicStats(all) {
  const top = (list) => list.slice(0, TOP).map(([n, p]) => [rankOf(list, p), n, p])
  const { ayahs, ayahsBefore } = all
  return {
    readers: all.readers,
    pages: all.pages,
    weekReaders: all.weekReaders,
    chart: all.chart,
    champion: all.champion,
    week: top(all.week),
    all: top(all.all),
    top: ayahs.slice(0, TOP_AYAHS).map((row) => [rankOf(ayahs, row[1]), row[1]]),
    readersNow: ayahs.length,
    lastTop: ayahsBefore.length ? ayahsBefore[0][1] : null,
  }
}

function placeOf(n, all) {
  if (!n) return null
  const place = (list) => {
    const mine = list.find((row) => row[0] === n)
    if (!mine) return null
    const ahead = list.filter((row) => row[1] > mine[1])
    return {
      rank: ahead.length + 1,
      of: list.length,
      pages: mine[1],
      gap: ahead.length ? round(ahead[ahead.length - 1][1] - mine[1]) : 0,
    }
  }
  const { ayahs, ayahsBefore } = all
  const mine = ayahs.find((row) => row[0] === n)
  const ahead = mine ? ayahs.filter((row) => row[1] > mine[1]) : []
  return {
    n,
    week: place(all.week),
    all: place(all.all),
    ayah: mine
      ? {
          rank: ahead.length + 1,
          of: ayahs.length,
          ayahs: mine[1],
          gap: ahead.length ? ahead[ahead.length - 1][1] - mine[1] : 0,
          ties: ayahs.filter((row) => row[1] === mine[1]).length - 1,
        }
      : null,
    wasFirst: ayahsBefore.some((row) => row[0] === n && row[1] === ayahsBefore[0][1]),
  }
}
