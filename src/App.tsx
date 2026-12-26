import { useEffect, useState } from 'react'
import { About } from './About'
import { enterFullscreen, leaveFullscreen } from './fullscreen'
import { hasAbout, surahs } from './quran'
import { Reader } from './Reader'
import { Guide } from './Guide'
import { SurahList } from './SurahList'

// نشانی‌ها: «#/» فهرست سوره‌ها، «#/2/15» آیهٔ ۱۵ سورهٔ ۲، «#/97/about» صفحهٔ «دربارهٔ سوره»
type Route = { guide: true } | { surah: number; about: true; question: number } | { surah: number; ayah: number }
function readRoute(): Route | null {
  if (location.hash === '#/help') return { guide: true as const }
  const m = /^#\/(\d+)(?:\/(\d+|about))?/.exec(location.hash)
  const surah = Number(m?.[1])
  if (!surahs.some((s) => s.id === surah)) return null
  if (m?.[2] === 'about' && hasAbout(surah))
    return { surah, about: true as const, question: Number(location.hash.split('/')[3]) || 0 }
  return { surah, ayah: Number(m?.[2]) || 1 }
}

export function App() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const sync = () => setRoute(readRoute())
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])

  // فقط صفحهٔ آیه تمام‌صفحه است؛ با هر جور برگشتن، نوارها هم برمی‌گردند.
  const reading = !!route && 'ayah' in route
  useEffect(() => {
    if (!reading) leaveFullscreen()
  }, [reading])

  // inApp یعنی صفحهٔ قبلی هم در همین برنامه است و «برگشت» به همان‌جا می‌رود.
  const go = (path: string) => {
    history.pushState({ inApp: true }, '', `#/${path}`)
    const next = readRoute()
    if (next && 'ayah' in next) enterFullscreen()
    setRoute(next)
  }
  const close = () => {
    if (history.state?.inApp) history.back()
    else {
      history.replaceState(null, '', '#/')
      setRoute(null)
    }
  }

  if (!route) return <SurahList onOpen={(surah, ayah = 1) => go(`${surah}/${ayah}`)}
    onGuide={() => go('help')} onAbout={(s, q) => go(`${s}/about${q ? '/' + q : ''}`)} />
  if ('guide' in route) return <Guide onClose={close} />
  if ('about' in route)
    return <About key={route.surah} surah={route.surah} question={route.question} onRead={(ayah) => go(`${route.surah}/${ayah}`)} onClose={close} />
  return <Reader key={`${route.surah}/${route.ayah}`} surah={route.surah} startAyah={route.ayah} onClose={close} />
}
