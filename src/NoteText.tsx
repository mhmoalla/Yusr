/** نام کتاب در ابتدای هر خط توضیح: «نمونه: …» */
const BOOK = /^((?:نمونه|المیزان):) /

/** «نمونه ۲/۲۶۰–۲۶۱ و ۲۷۷» ← «نمونه، جلد ۲، صفحه‌های ۲۶۰ تا ۲۶۱ و ۲۷۷» */
const address = (item: string) =>
  item.replace(
    /^(\S+) ([۰-۹]+)\/(.+)$/,
    (_, book: string, volume: string, pages: string) =>
      `${book}، جلد ${volume}، ${/[–و]/.test(pages) ? 'صفحه‌های' : 'صفحهٔ'} ${pages.replace(/–/g, ' تا ')}`,
  )

function Sources({ items }: { items: string[] }) {
  return items.map((item) => (
    <small className="note-source" key={item}>
      {address(item)}
    </small>
  ))
}

/** فقط در نمای کامل منبع می‌آید. اگر دو تفسیر داریم، نشانی هر یک زیر متن خودش است. */
export function NoteText({ nozul = '', text, source }: { nozul?: string; text: string; source?: string }) {
  const sources = source?.split('، ') ?? []
  const lines = text ? text.split('\n') : []
  return (
    <>
      {nozul && (
        <p>
          <b className="nozul">شأن نزول:</b> {nozul}
          {!lines.length && <Sources items={sources} />}
        </p>
      )}
      {lines.map((line) => {
        const book = BOOK.exec(line)
        const items = lines.length === 1 ? sources : sources.filter((s) => s.startsWith(line.split(':')[0] + ' '))
        return (
          <p key={line}>
            {book && <b className="tafsir">{book[1]} </b>}
            {book ? line.slice(book[0].length) : line}
            <Sources items={items} />
          </p>
        )
      })}
    </>
  )
}
