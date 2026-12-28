import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { fa } from './quran'
import { lastStats, loadStats, type Answer, type Row } from './stats'
import { syncBrowserBar } from './themes'
import './guide.css'
import './ranking.css'

const dayName = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', month: 'long', timeZone: 'UTC' })
const dayLabel = (day: number) =>
  dayName.format(Date.UTC(Math.floor(day / 10000), (Math.floor(day / 100) % 100) - 1, day % 100))

/** تا ۱۰ صفحه با یک رقم اعشار، تا کسی که کمتر از یک صفحه خوانده صفر نبیند. */
const amount = (pages: number) =>
  pages > 0 && pages < 0.1 ? 'کمتر از ۰٫۱' : pages.toLocaleString('fa-IR', { maximumFractionDigits: pages < 10 ? 1 : 0 })

const periods = [
  ['week', 'این هفته'],
  ['all', 'از اول'],
] as const

/** رتبه‌بندی بی‌نام خوانندگان. همین صفحه لینک عمومی آمار هم هست: «#/ranking» */
export function Ranking({ onClose }: { onClose: () => void }) {
  const [answer, setAnswer] = useState(lastStats)
  const [failed, setFailed] = useState(false)
  /** آنچه دیده می‌شود مال دفعهٔ قبل است */
  const [old, setOld] = useState(true)
  const [period, setPeriod] = useState<'week' | 'all'>('week')

  const load = useCallback(() => {
    setFailed(false)
    loadStats().then(
      (fresh) => {
        setAnswer(fresh)
        setOld(false)
      },
      () => setFailed(true),
    )
  }, [])
  useEffect(load, [load])
  useEffect(syncBrowserBar, [])
  useLayoutEffect(() => {
    scrollTo(0, 0)
  }, [])

  return (
    <main className="guide ranking">
      <header>
        <button type="button" onClick={onClose} aria-label="بازگشت به فهرست">
          <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 7 7-7 7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"/></svg>
        </button>
        <h1>رتبه‌بندی خوانندگان</h1>
      </header>
      {!answer && (
        <div className="ranking-wait" role="status">
          {failed ? (
            <>
              <p>آمار نیامد. اینترنت را بررسی کن.</p>
              <button type="button" onClick={load}>دوباره</button>
            </>
          ) : (
            <p>آمار دارد می‌آید…</p>
          )}
        </div>
      )}
      {answer && (
        <>
          <div className="ranking-periods" role="group" aria-label="بازهٔ رتبه‌بندی">
            {periods.map(([id, title]) => (
              <button key={id} type="button" aria-pressed={period === id} onClick={() => setPeriod(id)}>
                {title}
              </button>
            ))}
          </div>
          {old && (
            <p className="ranking-old" role="status">
              {failed ? 'آمار تازه نیامد؛ این مال دفعهٔ قبل است.' : 'آمار دارد تازه می‌شود…'}
            </p>
          )}
          <Mine me={answer.me} period={period} />
          <Top rows={answer.stats[period]} me={answer.me} period={period} />
          {answer.stats.champion && (
            <p className="ranking-champion">
              نفر اول هفتهٔ پیش: <b>خوانندهٔ {fa(answer.stats.champion[0])}</b> با {amount(answer.stats.champion[1])} صفحه
            </p>
          )}
          <Visitors stats={answer.stats} />
          <Share />
          <p className="ranking-note">
            هر صفحه یک صفحهٔ مصحف مدینه است و با ورق زدن شمرده می‌شود؛ هر آیه در روز یک بار. ورق خوردن همراه پخش صدا حساب نمی‌شود. هفته از شنبه شروع می‌شود.
          </p>
          <p className="ranking-note">
            نامی از کسی گرفته نمی‌شود. فقط تعداد صفحه و آیهٔ هر روز با یک شمارهٔ تصادفی فرستاده می‌شود، نه این‌که چه خوانده‌ای.
          </p>
        </>
      )}
    </main>
  )
}

type Me = Answer['me']

function Mine({ me, period }: { me: Me; period: 'week' | 'all' }) {
  if (!me) return null
  const place = me[period]
  return (
    <div className="ranking-mine">
      <p>تو خوانندهٔ {fa(me.n)} هستی</p>
      {place ? (
        <>
          <p className="ranking-place">
            رتبهٔ {fa(place.rank)} <small>از {fa(place.of)} نفر</small>
          </p>
          <p>
            {amount(place.pages)} صفحه خوانده‌ای.{' '}
            {place.gap > 0 ? `تا رتبهٔ بالاتر ${amount(place.gap)} صفحه مانده است.` : place.of > 1 && 'کسی از تو جلوتر نیست.'}
          </p>
        </>
      ) : (
        <p>{period === 'week' ? 'این هفته هنوز چیزی نخوانده‌ای.' : 'هنوز چیزی نخوانده‌ای.'} با اولین صفحه رتبه می‌گیری.</p>
      )}
    </div>
  )
}

function Top({ rows, me, period }: { rows: Row[]; me: Me; period: 'week' | 'all' }) {
  if (!rows.length) return <p className="ranking-empty">هنوز کسی در این فهرست نیست. نفر اول باش.</p>
  const place = me?.[period]
  // کسی که در ده نفر اول نیست، ردیف خودش را زیر آن‌ها می‌بیند.
  const list: Row[] = me && place && !rows.some((row) => row[1] === me.n) ? [...rows, [place.rank, me.n, place.pages]] : rows
  return (
    <table className="ranking-table">
      <thead>
        <tr>
          <th scope="col">رتبه</th>
          <th scope="col">خواننده</th>
          <th scope="col">صفحه</th>
        </tr>
      </thead>
      <tbody>
        {list.map(([rank, n, pages], i) => (
          <tr key={n} className={[n === me?.n && 'me', i === rows.length && 'apart'].filter(Boolean).join(' ') || undefined}>
            <td>{fa(rank)}</td>
            <td>
              خوانندهٔ {fa(n)}
              {n === me?.n && <b> (تو)</b>}
            </td>
            <td>{amount(pages)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Visitors({ stats }: { stats: Answer['stats'] }) {
  const { chart } = stats
  const last = chart.length - 1
  const [at, setAt] = useState(last)
  const most = Math.max(1, ...chart.map(([, count]) => count))
  return (
    <section>
      <h2>مراجعه‌ها</h2>
      <dl className="ranking-numbers">
        {([
          ['امروز', stats.chart[last][1], 'نفر'],
          ['این هفته', stats.weekReaders, 'نفر'],
          ['از اول', stats.readers, 'نفر'],
          ['خوانده‌شده', Math.floor(stats.pages), 'صفحه'],
        ] as const).map(([title, count, unit]) => (
          <div key={title}>
            <dt>{title}</dt>
            <dd>{fa(count)} <small>{unit}</small></dd>
          </div>
        ))}
      </dl>
      <p className="ranking-day" aria-live="polite">
        {at === last ? 'امروز' : dayLabel(chart[at][0])}: {fa(chart[at][1])} نفر
      </p>
      <div className="ranking-chart" role="group" aria-label="تعداد مراجعه در ۱۴ روز آخر" onPointerLeave={() => setAt(last)}>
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
    </section>
  )
}

function Share() {
  const [copied, setCopied] = useState(false)
  const share = async () => {
    const url = `${location.origin}${location.pathname}#/ranking`
    try {
      if (matchMedia('(pointer: coarse)').matches && navigator.share)
        return await navigator.share({ title: 'رتبه‌بندی خوانندگان قرآن یُسر', url })
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      // کاربر پنجرهٔ فرستادن را بست، یا مرورگر اجازهٔ کپی نداد
    }
  }
  return (
    <button type="button" className="ranking-share" onClick={share}>
      <span role="status">{copied ? 'لینک کپی شد' : 'فرستادن لینک این صفحه'}</span>
    </button>
  )
}
