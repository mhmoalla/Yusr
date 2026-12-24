/** نام کتاب در ابتدای هر خط توضیح: «نمونه: …» */
const BOOK = /^((?:نمونه|المیزان):) /

/** متن توضیح: شأن نزول اگر باشد، و بعد هر خط با نام تفسیری که از آن آمده. */
export function NoteText({ nozul = '', text }: { nozul?: string; text: string }) {
  return (
    <>
      {nozul && (
        <p>
          <b className="nozul">شأن نزول:</b> {nozul}
        </p>
      )}
      {text &&
        text.split('\n').map((line) => {
          const book = BOOK.exec(line)
          return (
            <p key={line}>
              {book && <b className="tafsir">{book[1]} </b>}
              {book ? line.slice(book[0].length) : line}
            </p>
          )
        })}
    </>
  )
}
