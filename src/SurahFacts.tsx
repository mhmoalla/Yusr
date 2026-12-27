import { fa, juzLabel, surahs, type About } from './quran'

/** مشخصات سوره در یک نگاه؛ هر ردیف یک خط. تا about بار نشده، فقط تعداد آیه و جزء می‌آید. */
export function SurahFacts({ surah, about }: { surah: number; about?: About }) {
  return (
    <dl className="about-facts">
      {about && (
        <>
          <dt>محل نزول</dt>
          <dd>
            {about.place}
            {about.placeNote && <small> ({about.placeNote})</small>}
          </dd>
        </>
      )}
      <dt>تعداد آیه</dt>
      <dd>{fa(surahs[surah - 1].ayahs)}</dd>
      <dt>جزء</dt>
      <dd>{juzLabel(surah)}</dd>
      {about && (
        <>
          <dt>موضوع</dt>
          <dd>{about.topic}</dd>
        </>
      )}
      {about?.names && (
        <>
          <dt>نام دیگر</dt>
          <dd>{about.names}</dd>
        </>
      )}
    </dl>
  )
}
