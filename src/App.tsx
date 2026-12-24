import { useEffect, useState } from 'react'
import { enterFullscreen, leaveFullscreen } from './fullscreen'
import { surahs } from './quran'
import { Reader } from './Reader'
import { SurahList } from './SurahList'

// نشانی‌ها: «#/» فهرست سوره‌ها، «#/2/15» آیهٔ ۱۵ سورهٔ ۲
function readRoute() {
  const m = /^#\/(\d+)(?:\/(\d+))?/.exec(location.hash)
  const surah = Number(m?.[1])
  return surahs.some((s) => s.id === surah) ? { surah, ayah: Number(m?.[2] ?? 1) } : null
}

export function App() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const sync = () => setRoute(readRoute())
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])

  const reading = route !== null
  useEffect(() => {
    if (!reading) leaveFullscreen()
  }, [reading])

  // اگر برنامه مستقیم روی یک آیه باز شده باشد، با اولین لمس تمام‌صفحه می‌شود.
  useEffect(() => {
    if (!readRoute()) return
    const first = (e: PointerEvent) => {
      if (readRoute() && !(e.target as Element).closest('.back')) enterFullscreen()
    }
    addEventListener('pointerup', first, { once: true })
    return () => removeEventListener('pointerup', first)
  }, [])

  const open = (surah: number) => {
    enterFullscreen()
    history.pushState({ fromList: true }, '', `#/${surah}/1`)
    setRoute(readRoute())
  }

  const close = () => {
    if (history.state?.fromList) history.back()
    else {
      history.replaceState(null, '', '#/')
      setRoute(null)
    }
  }

  if (route)
    return (
      <Reader key={`${route.surah}/${route.ayah}`} surah={route.surah} startAyah={route.ayah} onClose={close} />
    )
  return <SurahList onOpen={open} />
}
