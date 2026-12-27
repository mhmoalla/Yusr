import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/** sw.js را با فهرست پرونده‌های همین build می‌سازد تا برنامه بدون اینترنت هم باز شود. */
function offline(): Plugin {
  return {
    name: 'offline',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const shell: string[] = []
      const rest: string[] = []
      for (const [file, item] of Object.entries(bundle)) {
        if (!file.startsWith('assets/')) continue
        // قلم لاتین فقط اگر لازم شد می‌آید.
        const needed = item.type === 'chunk' ? !item.isDynamicEntry : !/latin/.test(file)
        ;(needed ? shell : rest).push(file)
      }
      const template = readFileSync(new URL('scripts/sw.js', import.meta.url), 'utf8')
      const page = readFileSync(new URL('index.html', import.meta.url), 'utf8')
      const version = createHash('sha256')
        .update(JSON.stringify([shell.sort(), rest.sort(), page]))
        .digest('hex')
        .slice(0, 10)
      // اگر دانلود نیمه‌کاره بماند، متن سوره‌ها و معنی‌ها باید زودتر از بقیه رسیده باشد.
      const first = [/\/surah-/, /\/\d+-/, /\/explain-/, /\/about-/]
      const rank = (file: string) => {
        const at = first.findIndex((name) => name.test(file))
        return at < 0 ? first.length : at
      }
      rest.sort((a, b) => rank(a) - rank(b))
      const source = template
        .replace('__VERSION__', version)
        .replace('__SHELL__', JSON.stringify(shell))
        .replace('__REST__', JSON.stringify(rest))
      this.emitFile({ type: 'asset', fileName: 'sw.js', source })
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [react(), offline()],
  // پورت ثابت، تا لینکی که روی گوشی باز شده با هر اجرا عوض نشود.
  server: { port: 5280, strictPort: true },
})
