import { useEffect, useState } from 'react'
import { surahs } from './quran'
import { Reader } from './Reader'
import { SurahList } from './SurahList'

// نشانی‌ها: «#/» فهرست سوره‌ها، «#/2/15» آیهٔ ۱۵ سورهٔ ۲.
// آیهٔ صفر یعنی اول سوره: صفحهٔ معرفی اگر سوره داشته باشد، وگرنه آیهٔ ۱.
function readRoute() {
  const m = /^#\/(\d+)(?:\/(\d+))?/.exec(location.hash)
  const surah = Number(m?.[1])
  return surahs.some((s) => s.id === surah) ? { surah, ayah: Number(m?.[2] ?? 0) } : null
}

export function App() {
  const [route, setRoute] = useState(readRoute)

  useEffect(() => {
    const sync = () => setRoute(readRoute())
    addEventListener('popstate', sync)
    return () => removeEventListener('popstate', sync)
  }, [])

  const open = (surah: number, ayah = 0) => {
    history.pushState({ fromList: true }, '', `#/${surah}/${ayah}`)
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
