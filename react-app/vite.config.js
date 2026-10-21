import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// the preview harness assigns a port via PORT; vite ignores it unless asked
export default defineConfig({
  plugins: [react()],
  server: { port: Number(process.env.PORT) || 5173 },
})
