import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  plugins: [react()],
  // پورت ثابت، تا لینکی که روی گوشی باز شده با هر اجرا عوض نشود.
  server: { port: 5280, strictPort: true },
})
