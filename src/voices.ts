/** پوشهٔ صدای هر قاری در everyayah.com؛ اولی پیش‌فرض است. */
export const reciters = [
  { id: 'Ghamadi_40kbps', name: 'غامدی' },
  { id: 'Parhizgar_48kbps', name: 'پرهیزگار' },
  { id: 'Minshawy_Murattal_128kbps', name: 'منشاوی' },
  { id: 'Abdul_Basit_Murattal_64kbps', name: 'عبدالباسط' },
  { id: 'Abdurrahmaan_As-Sudais_64kbps', name: 'سدیس' },
  { id: 'Maher_AlMuaiqly_64kbps', name: 'ماهر المعیقلی' },
] as const

export type Reciter = (typeof reciters)[number]

let reciter: Reciter = reciters[0]
let translation = true
try {
  reciter = reciters.find((r) => r.id === localStorage.getItem('reciter')) ?? reciter
  translation = localStorage.getItem('spoken-translation') !== 'off'
} catch {
  // حالت خصوصی مرورگر: همان پیش‌فرض‌ها
}

const save = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // حالت خصوصی مرورگر: فقط تا بسته‌شدن صفحه می‌ماند
  }
}

export const currentReciter = () => reciter
/** بعد از تلاوت هر آیه، ترجمه‌اش هم پخش شود؟ */
export const translationOn = () => translation

export function setReciter(value: Reciter) {
  reciter = value
  save('reciter', value.id)
}

export function setTranslation(value: boolean) {
  translation = value
  save('spoken-translation', value ? 'on' : 'off')
}
