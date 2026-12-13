import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // O CORS da API libera apenas a porta 5173; falhar é melhor do que trocar de porta em silêncio.
  server: { port: 5173, strictPort: true },
})
