import { fa } from './quran'

/** نقش‌های صفحهٔ «رتبهٔ هفتگی». رنگ همه از ranking.css می‌آید، پس با هر سه تم همین طرح است. */

/** نشان سه رتبهٔ اول؛ از چهارم به بعد فقط شماره در دایره. */
export function Medal({ rank }: { rank: number }) {
  if (rank > 3) return <span className="ranking-number" data-long={rank > 99 || undefined}>{fa(rank)}</span>
  return (
    <svg className="ranking-medal" data-rank={rank} viewBox="0 0 36 44" aria-hidden="true">
      <path className="medal-ribbon" d="M9 24 3 39l6.500-1.500L13.500 43l6-15zM27 24l6 15-6.500-1.500L22.500 43l-6-15z" />
      <circle className="medal-edge" cx="18" cy="17" r="16" />
      <circle className="medal-face" cx="18" cy="17" r="12.500" />
      <text x="18" y="17.500" textAnchor="middle" dominantBaseline="central">{fa(rank)}</text>
    </svg>
  )
}

const star = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r * 0.7} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r * 0.7} ${y}Q${x} ${y} ${x} ${y - r}Z`

/** قرآن باز روی رحل، زیر طاق */
export function Rehal() {
  return (
    <svg className="ranking-rehal" viewBox="0 0 120 128" aria-hidden="true">
      <path className="rehal-arch" d="M10 126V54C10 45 20 41 29 39C34 27 52 23 60 4C68 23 86 27 91 39C100 41 110 45 110 54V126" />
      <path className="rehal-arch strong" d="M16 122V58C16 50 26 47 34 45C39 34 54 30 60 15C66 30 81 34 86 45C94 47 104 50 104 58V122" />
      <path className="rehal-star" d={star(60, 42, 8) + star(41, 47, 3.5) + star(79, 47, 3.5)} />
      <path className="rehal-floor" d="M22 121H98" />
      <path className="rehal-back" d="M94 92H83L27 120H40Z" />
      <path className="rehal-front" d="M26 92H37L93 120H80Z" />
      <path className="rehal-cover" d="M17 83C33 81 49 85 60 93C71 85 87 81 103 83V88C87 86 71 90 60 99C49 90 33 86 17 88Z" />
      <path className="rehal-page" d="M60 62C50 53 36 51 24 54L19 83C33 81 49 84 60 92C71 84 87 81 101 83L96 54C84 51 70 53 60 62Z" />
      <path className="rehal-ink" d="M60 62V92M49 65C43 62.500 38 62 33 62.500M50 71C43 68.500 37 68 31.500 68.500M51 77C43 74.500 36 74 30 74.500M71 65C77 62.500 82 62 87 62.500M70 71C77 68.500 83 68 88.500 68.500M69 77C77 74.500 84 74 90 74.500" />
      <path className="rehal-mark" d="M34 52.500 32.500 66l3.700-2.200L39.500 67 41 53.500Z" />
    </svg>
  )
}

const ICONS = {
  book: 'M12 7C10 5.400 7 5 3.500 5.300V18C7 17.700 10 18.100 12 19.700C14 18.100 17 17.700 20.500 18V5.300C17 5 14 5.400 12 7ZM12 7V19.700',
  people: 'M12 11.500a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM6.500 18.500c0-3 2.300-4.500 5.500-4.500s5.500 1.500 5.500 4.500M6.700 11.300a2.500 2.500 0 0 1 .6-4.900M17.300 11.300a2.500 2.500 0 0 0-.6-4.900M2.500 17c0-1.900 1-3.200 2.700-3.700M21.500 17c0-1.900-1-3.200-2.700-3.700',
  calendar: 'M6 5.500h12a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7.500a2 2 0 0 1 2-2ZM4 10h16M8 3.500v3.500M16 3.500v3.500M8.500 14.500h.01M12 14.500h.01M15.500 14.500h.01',
  question: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM14.500 9.300a2.600 2.600 0 1 0-3.900 2.300Q12 12.300 12 13.600M12 16.600v.1',
}
export function Icon({ name }: { name: keyof typeof ICONS }) {
  return <svg className="ranking-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
}