import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { lastPlaces } from './lastRead'
import { fa } from './quran'
import { lastStats, loadStats, todayAyahs, type Answer, type Place, type Row } from './stats'
import { syncBrowserBar } from './themes'
import './guide.css'
import './ranking.css'

const dayName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const dayTime = (day: number) => Date.UTC(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100)
const dayLabel = (day: number) => dayName.format(dayTime(day))

const ORDINALS = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم']
const rankLabel = (rank: number) => (ORDINALS[rank - 1] ? `نفر ${ORDINALS[rank - 1]}` : `رتبهٔ ${fa(rank)}`)

/** در جمله «یک آیه» روان‌تر از «۱ آیه» است؛ در فهرست، رقم می‌آید. */
const count = (n: number) => (n === 1 ? 'یک' : fa(n))

/** فاصلهٔ بیشتر از این، قدم بعدی نیست و فقط دلسرد می‌کند. */
const NEAR = 50
/** کمتر از این تعداد، گفتنش به تازه‌وارد کمکی نمی‌کند. */
const CROWD = 10
const BLESSING = 'خدا قبول کند.'

/**
 * رتبه‌بندی بی‌نام قرآن‌خوانی. همین صفحه لینک عمومی هم هست: «#/ranking»
 * لحن: اول این‌که چقدر خوانده‌ای و قدم بعدی چیست، بعد رتبه. نه تعبیر شکست دادن دیگران، نه «نفر ۲۴ از ۲۴»،
 * نه واژهٔ «خواننده» (آوازخوان فهمیده می‌شود). به کسی هم «نخوانده‌ای» گفته نمی‌شود: شاید گوش داده باشد و شمرده نشده باشد. دلیلش در README، بخش «آمار و رتبه‌بندی».
 */
export function Ranking({ onRead, onClose }: { onRead: (surah: number, ayah: number) => void; onClose: () => void }) {
  const [answer, setAnswer] = useState(lastStats)
  const [state, setState] = useState<'wait' | 'fresh' | 'failed'>('wait')

  const load = useCallback(() => {
    setState('wait')
    loadStats().then(
      (fresh) => {
        setAnswer(fresh)
        setState('fresh')
      },
      () => setState('failed'),
    )
  }, [])
  useEffect(load, [load])
  useEffect(syncBrowserBar, [])
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [])

  const [place] = useState(() => lastPlaces()[0])
  const stats = answer?.stats
  const mine = answer?.me?.ayah ?? undefined
  const newcomer = !place && !mine
  const card = cardOf({ answer, state, newcomer })
  const readers = stats?.readersNow ?? 0
  const again = <button type="button" className="ranking-again" onClick={load}>دوباره</button>

  return (
    <main className="guide ranking">
      <header>
        <button type="button" onClick={onClose} aria-label="بازگشت به فهرست">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <h1>رتبه‌بندی قرآن‌خوانی</h1>
      </header>
      <p className="ranking-when" role="status">
        {stats?.top && state === 'wait' ? 'رتبه‌ها دارد تازه می‌شود…'
          : stats?.top && state === 'failed' ? <>رتبه‌های تازه نیامد؛ این‌ها مال دفعهٔ قبل است. {again}</>
          : newcomer && readers >= CROWD ? `این هفته ${fa(readers)} نفر قرآن خوانده‌اند`
          : (!stats || stats.top) && 'این هفته، از شنبه تا امروز'}
      </p>

      <section className="ranking-card">
        <div>
          <h2>{card.big}</h2>
          {card.lines.map((line) => <p key={line}>{line}</p>)}
        </div>
        <button type="button" onClick={() => (place ? onRead(place.surah, place.ayah) : onRead(1, 1))}>
          {place ? 'ادامهٔ خواندن' : 'شروع خواندن'}
        </button>
      </section>

      {!stats && state === 'wait' && <div className="ranking-ghost" aria-hidden="true">{[1, 2, 3, 4, 5].map((n) => <span key={n} />)}</div>}
      {!stats && state === 'failed' && <p className="ranking-none">رتبه‌ها نیامد. اینترنت را بررسی کن. {again}</p>}
      {stats && !stats.top && <p className="ranking-none">رتبه‌ها به‌زودی اینجا می‌آید.</p>}
      {!!stats?.top?.length && <Top rows={stats.top} mine={mine} />}
      {!!stats?.lastTop && (
        <p className="ranking-last">
          {answer?.me?.wasFirst
            ? `نفر اول هفتهٔ پیش تو بودی.${card.blessed ? '' : ` ${BLESSING}`}`
            : `نفر اول هفتهٔ پیش: ${fa(stats.lastTop)} آیه`}
        </p>
      )}
      {stats && <Visits stats={stats} />}
      <details className="ranking-more">
        <summary>چطور حساب می‌شود؟</summary>
        <p>
          هر آیه‌ای که بخوانی و ورق بزنی، روزی یک بار شمرده می‌شود. ورق زدنِ تند و گوش دادن به پخش صدا حساب نمی‌شود. هفته از شنبه شروع می‌شود. نام کسی گرفته نمی‌شود و معلوم نمی‌شود چه خوانده‌ای.
        </p>
      </details>
      <Share />
    </main>
  )
}

interface Card {
  big: string
  lines: string[]
  /** «خدا قبول کند» در کارت آمده و در صفحه تکرار نمی‌شود. */
  blessed?: boolean
}

function cardOf({ answer, state, newcomer }: { answer?: Answer; state: 'wait' | 'fresh' | 'failed'; newcomer: boolean }): Card {
  const stats = answer?.stats
  const old = stats && !stats.top
  if (newcomer)
    return {
      big: 'قرآن یُسر',
      lines: [
        'قرآن با ترجمهٔ کلمه‌به‌کلمه',
        old ? 'نام و ثبت‌نام نمی‌خواهد.' : 'با خواندن چند آیه وارد رتبه‌بندی می‌شوی؛ نام و ثبت‌نام نمی‌خواهد.',
      ],
    }
  if (!stats?.top) {
    // رتبه نرسیده یا سرور هنوز نسخهٔ قبلی است؛ فقط آنچه خود گوشی می‌داند.
    const today = todayAyahs()
    const waiting = !stats && state === 'wait'
    if (today) return { big: `امروز ${count(today)} آیه خوانده‌ای`, lines: waiting ? ['رتبه‌ات دارد می‌آید…'] : [] }
    // شاید این هفته رتبه‌ای نداشته باشد؛ پس «رتبه‌ات» وعده داده نمی‌شود.
    return waiting ? { big: 'رتبه‌ها دارد می‌آید…', lines: [] } : { big: 'خوش برگشتی', lines: ['از همان‌جا که بودی ادامه بده.'] }
  }

  const mine = answer?.me?.ayah
  if (!mine) {
    if (stats.top.length) return { big: 'این هفته هنوز رتبه نداری', lines: ['با خواندن و ورق زدنِ چند آیه وارد رتبه‌بندی می‌شوی.'] }
    const saturday = new Date(dayTime(stats.chart[stats.chart.length - 1][0])).getUTCDay() === 6
    return saturday
      ? { big: 'هفتهٔ تازه شروع شد', lines: ['رتبه‌بندی هنوز خالی است. تو شروع کن.'] }
      : { big: 'رتبه‌بندی هنوز خالی است', lines: ['این هفته را تو شروع کن.'] }
  }

  const { rank, of, ayahs, gap, ties } = mine
  if (rank === 1) {
    const how =
      of === 1 ? `این هفته فعلاً فقط تو رتبه داری: ${count(ayahs)} آیه.`
      : ties ? `تو و ${count(ties)} نفر دیگر، هر کدام ${count(ayahs)} آیه خوانده‌اید.`
      : `این هفته بیشتر از همه خوانده‌ای: ${count(ayahs)} آیه.`
    return { big: 'نفر اول این هفته', lines: [how, BLESSING], blessed: true }
  }
  const read = `این هفته ${count(ayahs)} آیه خوانده‌ای`
  const next = gap <= NEAR ? [`با ${count(gap)} آیهٔ دیگر یک پله بالاتر می‌روی.`] : []
  if (rank <= Math.ceil(of / 2)) return { big: `${rankLabel(rank)} از ${fa(of)} نفر`, lines: [`${read}.`, ...next] }
  // در نیمهٔ پایین، خواندن خود شخص درشت است، نه رتبه‌اش.
  return { big: read, lines: [...next, `رتبهٔ تو: ${fa(rank)}`] }
}

function Top({ rows, mine }: { rows: Row[]; mine?: Place }) {
  // هم‌رتبه‌ها عین هم‌اند، پس اولین ردیف با رتبهٔ کاربر، ردیف خود اوست.
  const at = mine ? rows.findIndex(([rank]) => rank === mine.rank) : -1
  const row = (rank: number, ayahs: number, me: boolean, key: string) => (
    <li key={key} className={me ? 'me' : undefined}>
      <span>{rankLabel(rank)}{me && ' · تو'}</span>
      <span>{fa(ayahs)} آیه</span>
    </li>
  )
  return (
    <section className="ranking-top">
      <h2>بیشترین خواندن این هفته</h2>
      <ol>
        {rows.map(([rank, ayahs], i) => row(rank, ayahs, i === at, String(i)))}
        {mine && at < 0 && (
          <>
            {mine.rank > rows.length + 1 && <li className="gap" aria-hidden="true">⋯</li>}
            {row(mine.rank, mine.ayahs, true, 'me')}
          </>
        )}
      </ol>
    </section>
  )
}

function Visits({ stats }: { stats: Answer['stats'] }) {
  const { chart } = stats
  const last = chart.length - 1
  const [at, setAt] = useState(last)
  const today = chart[last][1]
  const most = Math.max(1, ...chart.map(([, count]) => count))
  return (
    <>
      {today > 0 && <p className="ranking-today">امروز {fa(today)} نفر به برنامه سر زده‌اند.</p>}
      <details className="ranking-more">
        <summary>مراجعهٔ روزهای قبل</summary>
        <p className="ranking-day" aria-live="polite">
          {at === last ? 'امروز' : dayLabel(chart[at][0])}: {fa(chart[at][1])} نفر
        </p>
        <div className="ranking-chart" role="group" aria-label="تعداد مراجعه در ۱۴ روز آخر" onPointerLeave={(e) => e.pointerType === 'mouse' && setAt(last)}>
          {chart.map(([day, count], i) => (
            <button key={day} type="button" aria-label={`${dayLabel(day)}: ${fa(count)} نفر`} aria-pressed={i === at}
              onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)} onClick={() => setAt(i)}>
              <span style={{ height: `${(count / most) * 100}%` }} />
            </button>
          ))}
        </div>
        <p className="ranking-axis" aria-hidden="true">
          <span>{dayLabel(chart[0][0])}</span>
          <span>امروز</span>
        </p>
        <p>از اول تا امروز {fa(stats.readers)} نفر آمده‌اند.</p>
      </details>
    </>
  )
}

function Share() {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = `${location.origin}${location.pathname}#/ranking`
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share)
        return await navigator.share({ title: 'رتبه‌بندی قرآن‌خوانی در قرآن یُسر', url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // کاربر پنجرهٔ فرستادن را بست، یا مرورگر اجازهٔ کپی نداد
    }
  }
  return (
    <button type="button" className="ranking-share" onClick={share}>
      <span role="status">{copied ? 'لینک کپی شد' : 'دعوت دوستان'}</span>
    </button>
  )
}
