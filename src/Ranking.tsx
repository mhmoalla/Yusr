import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { Arch } from './Arch'
import { lastPlaces } from './lastRead'
import { fa } from './quran'
import { Icon, Medal, Rehal } from './RankingArt'
import { isFresh, lastStats, loadStats, todayAyahs, weekRead, type Answer, type Place, type Row } from './stats'
import { syncBrowserBar } from './themes'
import './guide.css'
import './ranking.css'

const dayName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const dayTime = (day: number) => Date.UTC(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100)
const dayLabel = (day: number) => dayName.format(dayTime(day))

const ORDINALS = ['اول', 'دوم', 'سوم', 'چهارم', 'پنجم', 'ششم', 'هفتم', 'هشتم', 'نهم', 'دهم']
const rankName = (rank: number) => `رتبهٔ ${ORDINALS[rank - 1] ?? fa(rank)}`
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
  const [state, setState] = useState<'wait' | 'fresh' | 'failed'>(() => (isFresh() ? 'fresh' : 'wait'))
  /** چند لحظه پس از رسیدن جواب، تا معلوم شود انتظار تمام شده است */
  const [arrived, setArrived] = useState(false)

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
  useEffect(() => {
    if (!isFresh()) load()
  }, [load])
  useEffect(() => {
    if (state !== 'fresh') return
    setArrived(true)
    const timer = setTimeout(() => setArrived(false), 2500)
    return () => clearTimeout(timer)
  }, [state])
  useEffect(syncBrowserBar, [])
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [])

  const [place] = useState(() => lastPlaces()[0])
  const stats = answer?.stats
  const [week] = useState(() => weekRead(0))
  // پس از آخرین جواب سرور باز هم خوانده است؛ تا جواب تازه بیاید، عدد خود گوشی درست است.
  const behind = state !== 'fresh' && !!week && week.ayahs !== (answer?.me?.ayah?.ayahs ?? 0)
  const mine = (!behind && answer?.me?.ayah) || undefined
  const newcomer = !place && !mine && !week?.ayahs
  const card = cardOf({ answer, state, newcomer, behind })
  const readers = stats?.readersNow ?? 0
  const again = <button type="button" className="ranking-again" onClick={load}>دوباره</button>

  return (
    <main className="guide ranking" aria-busy={state === 'wait'}>
      <Arch />
      <header className="ranking-head">
        <button type="button" onClick={onClose} aria-label="بازگشت به فهرست">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <h1>رتبهٔ هفتگی</h1>
      </header>
      {/* جواب سرور ۳ تا ۵ ثانیه طول می‌کشد؛ همین‌جا گفته می‌شود که باید صبر کرد و کی تمام شد. */}
      <p className="ranking-when" role="status">
        {state === 'wait' ? <><Spinner />صبر کن، رتبه‌ها دارد به‌روز می‌شود…</>
          : arrived && stats?.top ? <><svg className="ranking-check" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>رتبه‌ها به‌روز شد</>
          : stats?.top && state === 'failed' ? <span>رتبه‌های تازه نیامد؛ این‌ها مال دفعهٔ قبل است. {again}</span>
          : (!stats || stats.top) && <span className="ranking-week">{newcomer && readers >= CROWD ? `این هفته ${fa(readers)} نفر قرآن خوانده‌اند` : 'این هفته، از شنبه تا امروز'}</span>}
      </p>

      {!stats && state === 'wait' && (
        <ol className="ranking-top" aria-hidden="true">
          {[1, 2, 3, 4, 5].map((n) => <li key={n} className="ghost"><Medal rank={n} /><div><p><i /><i /></p><span className="ranking-bar" /></div></li>)}
        </ol>
      )}
      {!stats && state === 'failed' && <p className="ranking-none">رتبه‌ها نیامد. اینترنت را بررسی کن. {again}</p>}
      {stats && !stats.top && <p className="ranking-none">رتبه‌ها به‌زودی اینجا می‌آید.</p>}
      {stats?.top && (stats.top.length > 0 || behind) && (
        <Top rows={stats.top} mine={mine} wait={state === 'wait'}
          pending={behind ? { ayahs: week!.ayahs, before: answer?.me?.ayah?.rank } : undefined} />
      )}
      <section className="ranking-card">
        <div className="ranking-mine">
          <div>
            <h2>{card.big}</h2>
            {card.lines.map((line) => <p key={line}>{line}</p>)}
          </div>
          <Rehal />
        </div>
        <button type="button" onClick={() => (place ? onRead(place.surah, place.ayah) : onRead(1, 1))}>
          <Icon name="book" />
          {place ? 'ادامهٔ خواندن' : 'شروع خواندن'}
        </button>
      </section>

      {!!stats?.lastTop && (
        <p className="ranking-last">
          {answer?.me?.wasFirst
            ? `نفر اول هفتهٔ پیش تو بودی.${card.blessed ? '' : ` ${BLESSING}`}`
            : `نفر اول هفتهٔ پیش: ${fa(stats.lastTop)} آیه`}
        </p>
      )}
      {stats && <Visits stats={stats} />}
      <details className="ranking-more">
        <summary><Icon name="question" />چطور حساب می‌شود؟</summary>
        <p>
          هر آیه‌ای که بخوانی، روزی یک بار شمرده می‌شود. ورق زدنِ تند و گوش دادن به پخش صدا حساب نمی‌شود. هفته از شنبه شروع می‌شود. نام کسی گرفته نمی‌شود و معلوم نمی‌شود چه خوانده‌ای.
        </p>
      </details>
      <Share />
    </main>
  )
}

const Spinner = () => <span className="ranking-spin" aria-hidden="true" />

interface Card {
  big: string
  lines: string[]
  /** «خدا قبول کند» در کارت آمده و در صفحه تکرار نمی‌شود. */
  blessed?: boolean
}

function cardOf({ answer, state, newcomer, behind }: {
  answer?: Answer
  state: 'wait' | 'fresh' | 'failed'
  newcomer: boolean
  behind: boolean
}): Card {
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
  const week = weekRead(0)
  const today = todayAyahs()
  if (!stats?.top || behind) {
    // رتبه نرسیده یا سرور هنوز نسخهٔ قبلی است؛ فقط آنچه خود گوشی می‌داند.
    const waiting = !old && state === 'wait'
    if (week?.ayahs)
      return {
        big: `این هفته ${count(week.ayahs)} آیه خوانده‌ای`,
        lines: waiting ? ['رتبه‌ات دارد می‌آید…'] : stats?.top ? ['رتبه‌ات هنوز تازه نشده است.'] : [],
      }
    if (today) return { big: `امروز ${count(today)} آیه خوانده‌ای`, lines: waiting ? ['رتبه‌ات دارد می‌آید…'] : [] }
    const before = weekRead(1)?.ayahs
    if (before)
      return { big: `هفتهٔ پیش ${count(before)} آیه خواندی`, lines: [waiting ? 'رتبه‌ها دارد می‌آید…' : 'از همان‌جا که بودی ادامه بده.'] }
    // شاید این هفته رتبه‌ای نداشته باشد؛ پس «رتبه‌ات» وعده داده نمی‌شود.
    return waiting ? { big: 'رتبه‌ها دارد می‌آید…', lines: [] } : { big: 'خوش برگشتی', lines: ['از همان‌جا که بودی ادامه بده.'] }
  }

  const mine = answer?.me?.ayah
  if (!mine) {
    // هفته از آنچه دارد شروع می‌شود، نه از نداشتن. «کمتر از هفتهٔ پیش» هیچ‌جا گفته نمی‌شود.
    const before = weekRead(1)?.ayahs
    const last = before && `هفتهٔ پیش ${count(before)} آیه خواندی`
    if (stats.top.length)
      return last
        ? { big: last, lines: ['با خواندن چند آیه، این هفته هم وارد رتبه‌بندی می‌شوی.'] }
        : { big: 'این هفته هنوز رتبه نداری', lines: ['با خواندن چند آیه وارد رتبه‌بندی می‌شوی.'] }
    const saturday = new Date(dayTime(stats.chart[stats.chart.length - 1][0])).getUTCDay() === 6
    if (last)
      return { big: last, lines: [saturday ? 'هفتهٔ تازه شروع شد. تو شروع کن.' : 'رتبه‌بندی این هفته هنوز خالی است. تو شروع کن.'] }
    return saturday
      ? { big: 'هفتهٔ تازه شروع شد', lines: ['رتبه‌بندی هنوز خالی است. تو شروع کن.'] }
      : { big: 'رتبه‌بندی هنوز خالی است', lines: ['این هفته را تو شروع کن.'] }
  }

  const { rank, of, ayahs, gap, ties } = mine
  // تعداد روز را فقط گوشی می‌داند؛ اگر جمعش با سرور یکی نیست، شاید روزی کم باشد و گفته نمی‌شود.
  const days = week?.ayahs === ayahs ? week.days : 0
  const inDays = days > 1 ? ` در ${fa(days)} روز` : ''
  if (rank === 1) {
    const how =
      of === 1 ? `فعلاً فقط تو رتبه داری: ${count(ayahs)} آیه${inDays}.`
      : ties ? `تو و ${count(ties)} نفر دیگر، هر کدام ${count(ayahs)} آیه خوانده‌اید.`
      : `بیشتر از همه خوانده‌ای: ${count(ayahs)} آیه${inDays}.`
    return { big: 'نفر اول این هفته', lines: [how, BLESSING], blessed: true }
  }
  const next =
    gap <= NEAR && ayahs + gap === stats.top[0]?.[1] ? [`اگر ${count(gap)} آیهٔ دیگر بخوانی، با نفر اول برابر می‌شوی.`]
    : gap <= NEAR ? [`با ${count(gap)} آیهٔ دیگر یک پله بالاتر می‌روی.`]
    : days && !today ? [`امروز هم بخوانی، می‌شود ${fa(days + 1)} روز.`]
    : []
  if (rank <= Math.ceil(of / 2)) return { big: `${rankName(rank)} از ${fa(of)} نفر`, lines: [`این هفته ${count(ayahs)} آیه${inDays} خوانده‌ای.`, ...next] }
  // در نیمهٔ پایین، خواندن خود شخص درشت است، نه رتبه‌اش.
  return { big: `این هفته ${count(ayahs)} آیه خوانده‌ای`, lines: [`${inDays && `${inDays.trim()} · `}رتبهٔ تو: ${fa(rank)}`, ...next] }
}

/** پیش از این اندازه از نوار، جا برای نوشتهٔ فاصله هست. */
const ROOM = 0.4

function Top({ rows, mine, wait, pending }: {
  rows: Row[]
  mine?: Place
  wait: boolean
  /** خواندنی که هنوز در رتبه‌ها حساب نشده؛ before رتبهٔ پیش از آن است. */
  pending?: { ayahs: number; before?: number }
}) {
  // هم‌رتبه‌ها عین هم‌اند، پس اولین ردیف با رتبهٔ کاربر، ردیف خود اوست.
  const own = mine?.rank ?? pending?.before
  const at = rows.findIndex(([rank]) => rank === own)
  const most = Math.max(1, rows[0]?.[1] ?? 0, pending?.ayahs ?? 0)
  const row = (key: string, rank: number, ayahs: number, me?: Place) => {
    const share = ayahs / most
    const away = me && me.rank > 1 && me.gap <= NEAR && share <= ROOM
    return (
      <li key={key} className={me ? 'me' : undefined}>
        <Medal rank={rank} />
        <div>
          <p>
            <span>{rankLabel(rank)}</span>
            {me && <b>تو</b>}
            <span>{fa(ayahs)} آیه</span>
          </p>
          <span className={away ? 'ranking-bar away' : 'ranking-bar'}>
            <i style={{ width: `${share * 100}%` }} />
            {away && <small>{fa(me.gap)} آیه تا {ayahs + me.gap === rows[0][1] ? 'نفر اول' : 'پلهٔ بعد'}</small>}
          </span>
        </div>
      </li>
    )
  }
  return (
    <ol className={wait ? 'ranking-top wait' : 'ranking-top'} aria-label="بیشترین خواندن این هفته">
      {/* ردیف قبلیِ خود کاربر کنار می‌رود تا کنار ردیف تازه‌اش دو بار دیده نشود. */}
      {rows.map(([rank, ayahs], i) => (pending && i === at ? null : row(String(i), rank, ayahs, i === at ? mine : undefined)))}
      {mine && at < 0 && (
        <>
          {mine.rank > rows.length + 1 && <li className="gap" aria-hidden="true">⋯</li>}
          {row('me', mine.rank, mine.ayahs, mine)}
        </>
      )}
      {pending && (
        <li className="me">
          {wait ? <Spinner /> : <span className="ranking-number">؟</span>}
          <div>
            <p>
              <b>تو</b>
              <span>{fa(pending.ayahs)} آیه</span>
            </p>
            <small>{wait ? 'رتبه‌ات دارد حساب می‌شود…' : 'رتبه‌ات هنوز تازه نشده است.'}</small>
          </div>
        </li>
      )}
    </ol>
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
      {today > 0 && <p className="ranking-today"><Icon name="people" />امروز {fa(today)} نفر به برنامه سر زده‌اند.</p>}
      <details className="ranking-more">
        <summary><Icon name="calendar" />مراجعهٔ روزهای قبل</summary>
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
        return await navigator.share({ title: 'رتبهٔ هفتگی در قرآن یُسر', url })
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
