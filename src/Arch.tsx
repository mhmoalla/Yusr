/** طاق بالای صفحهٔ اول. رنگ‌هایش از تم می‌آید، پس با هر سه تم همین طرح است. */
export function Arch() {
  return (
    <div className="arch" aria-hidden="true">
      <svg viewBox="0 0 1024 304">
        <path className="arch-inside" d={`${ARCH}V312H0Z`} />
        <path className="arch-line" d={ARCH} />
        <Side />
        <g transform="matrix(-1 0 0 1 1024 0)">
          <Side />
        </g>
        <path className="arch-line" d="M512 47V147" />
      </svg>
    </div>
  )
}

const ARCH =
  'M0 302C12 258 66 224 138 223C138 187 168 163 218 164C222 126 268 116 320 100C376 82 432 62 466 46C494 32 509 20 512 4' +
  'C515 20 530 32 558 46C592 62 648 82 704 100C756 116 802 126 806 164C856 163 886 187 886 223C958 224 1012 258 1024 302'

/** نیمهٔ چپ نقش گل و خط کنار اسم؛ نیمهٔ راست قرینهٔ همین است. */
function Side() {
  return (
    <>
      <path className="arch-line" d="M155 250H311" />
      <path className="arch-gold" d="M147 243l7 7-7 7-7-7zM318 243l7 7-7 7-7-7z" />
      {/* غنچهٔ بالا و پایین */}
      <path className="arch-line" d="M512 47C509 59 498 64 498 76C498 86 505 91 512 95" />
      <path className="arch-line" d="M512 147C509 136 498 132 498 121C498 112 505 107 512 103" />
      <path className="arch-gold" d="M512 64C507 71 504 76 512 86ZM512 132C508 127 505 121 512 112Z" />
      {/* برگ کناری */}
      <path
        className="arch-line"
        d="M512 99C504 80 492 73 480 78C476 88 468 90 463 96C460 99 458 100 455 101C458 102 460 103 463 106C468 112 476 113 480 122C492 127 504 118 512 99"
      />
      <path className="arch-gold" d="M508 98C500 87 492 83 485 86C484 93 490 97 508 98ZM508 101C498 101 484 104 485 113C493 117 502 112 508 101ZM480 99C475 95 470 97 465 101C471 105 476 105 480 99Z" />
    </>
  )
}
