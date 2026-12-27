/**
 * برنامه بدون اینترنت هم باز می‌شود (scripts/sw.js).
 * در مرورگر فقط سوره‌هایی که باز شده‌اند ذخیره می‌شوند؛ در برنامهٔ نصب‌شده کل قرآن، حدود ۳ مگابایت.
 * در لینک وای‌فای (بی https) و هنگام npm run dev کاری نمی‌کند.
 */
export function workOffline() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  const worker = navigator.serviceWorker
  const { standalone, connection } = navigator as { standalone?: boolean; connection?: { saveData?: boolean } }

  const saveAll = () => {
    // کاربری که «صرفه‌جویی در داده» را روشن کرده، سوره‌ها را یکی‌یکی می‌گیرد.
    if (!connection?.saveData) worker.ready.then((r) => r.active?.postMessage('save-all'))
  }
  addEventListener('appinstalled', saveAll)
  if (standalone || matchMedia('(display-mode: standalone)').matches) {
    saveAll()
    // نسخهٔ تازه که آمد، سوره‌های عوض‌شده هم گرفته می‌شوند.
    worker.addEventListener('controllerchange', saveAll)
  }

  // بعد از باز شدن صفحه، تا اولین نمایش کند نشود.
  addEventListener('load', () => worker.register('./sw.js').catch(() => {}))
}
