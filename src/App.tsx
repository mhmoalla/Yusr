import { useEffect, useState } from 'react'
import { About } from './About'
import { ChangeLog } from './ChangeLog'
import { Marks } from './Marks'
import { Ranking } from './Ranking'
import { hasAbout, surahs, type ChartMark } from './quran'
import { Reader } from './Reader'
import { Guide } from './Guide'
import { hasStats } from './stats'
import { SurahList } from './SurahList'

// نشانی‌ها: «#/» فهرست سوره‌ها، «#/2/15» آیهٔ ۱۵ سورهٔ ۲، «#/2/0» صفحهٔ عنوان سورهٔ ۲،«#/97/about» صفحهٔ «دربارهٔ سوره»، «#/help/move» بخشی از راهنما، «#/marks» آیه‌های نشان‌شده، «#/ranking» رتبه‌بندی
type Route = { guide: true; topic?: string } | { changes: true } | { marks: true } | { ranking: true } | { surah: number; about: true; question: number } | { surah: number; ayah: number; jump: number }
function readRoute(): Route | null {
  const help = /^#\/help(?:\/(\w+))?$/.exec(location.hash)
  if (help) return { guide: true as const, topic: help[1] }
  if (location.hash === '#/changes') return { changes: true as const }
  if (location.hash === '#/marks') return { marks: true as const }
  if (hasStats && location.hash === '#/ranking') return { ranking: true as const }
  const m = /^#\/(\d+)(?:\/(\d+|about))?/.exec(location.hash)
  const surah = Number(m?.[1])
  if (!surahs.some((s) => s.id === surah)) return null
  if (m?.[2] === 'about' && hasAbout(surah))
    return { surah, about: true as const, question: Number(location.hash.split('/')[3]) || 0 }
  return { surah, ayah: m?.[2] === '0' ? 0 : Number(m?.[2]) || 1, jump: Number(history.state?.jump) || 0 }
}

export function App() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const sync = () => setRoute(readRoute())
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])

  // inApp یعنی صفحهٔ قبلی هم در همین برنامه است و «برگشت» به همان‌جا می‌رود.
  const go = (path: string) => {
    history.pushState({ inApp: true }, '', `#/${path}`)
    setRoute(readRoute())
  }
  /**
   * رفتن از نمودار به یکی از آیه‌هایش. فقط بار اول صفحه‌ای به تاریخچه اضافه می‌شود؛
   * پس خواننده هر چند آیه را هم ببیند، با یک «برگشت» به همان جایی می‌رسد که می‌خواند.
   */
  const jump = (surah: number, ayah: number, word: number, chart: ChartMark) => {
    const state = { inApp: true, jump: (Number(history.state?.jump) || 0) + 1, word, chart }
    const path = `#/${surah}/${ayah}`
    if (history.state?.chart) history.replaceState(state, '', path)
    else history.pushState(state, '', path)
    setRoute(readRoute())
  }
  const close = () => {
    if (history.state?.inApp) history.back()
    else {
      history.replaceState(null, '', '#/')
      setRoute(null)
    }
  }

  if (!route) return <SurahList onOpen={(surah, ayah = 1) => go(`${surah}/${ayah}`)}
    onGuide={() => go('help')} onChanges={() => go('changes')} onMarks={() => go('marks')} onRanking={() => go('ranking')} onAbout={(s, q) => go(`${s}/about${q ? '/' + q : ''}`)} />
  if ('guide' in route) return <Guide topic={route.topic} onClose={close} />
  if ('changes' in route) return <ChangeLog onHelp={(topic) => go(`help/${topic}`)} onClose={close} />
  if ('marks' in route) return <Marks onOpen={(surah, ayah) => go(`${surah}/${ayah}`)} onClose={close} />
  if ('ranking' in route) return <Ranking onRead={(surah, ayah) => go(`${surah}/${ayah}`)} onClose={close} />
  if ('about' in route)
    return <About key={route.surah} surah={route.surah} question={route.question} onRead={(ayah) => go(`${route.surah}/${ayah}`)} onClose={close} />
  return <Reader key={`${route.surah}/${route.ayah}/${route.jump}`} surah={route.surah} startAyah={route.ayah}
    onAbout={(surah) => go(`${surah}/about`)} onJump={jump} onClose={close} />
}
