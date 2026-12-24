// رنگ هر تم در styles.css تعریف شده؛ اینجا فقط نام و رنگ نمونهٔ دکمه است.
export const themes = [
  { id: 'night', name: 'مشکی', bg: '#121110', ink: '#cdc6b9' },
  { id: 'cream', name: 'کرم', bg: '#f4ecd8', ink: '#33291c' },
  { id: 'forest', name: 'سبز تیره', bg: '#15211d', ink: '#cdd2c3' },
] as const

export type ThemeId = (typeof themes)[number]['id']

export function currentTheme(): ThemeId {
  const id = document.documentElement.dataset.theme
  return themes.find((t) => t.id === id)?.id ?? 'night'
}

export function applyTheme(id: ThemeId) {
  document.documentElement.dataset.theme = id
  syncBrowserBar()
  try {
    localStorage.setItem('theme', id)
  } catch {
    // حالت خصوصی مرورگر: تم فقط تا بسته‌شدن صفحه می‌ماند
  }
}

export function syncBrowserBar() {
  const theme = themes.find((t) => t.id === currentTheme())!
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme.bg)
}
