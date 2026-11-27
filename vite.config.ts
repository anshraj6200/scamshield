import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://anshraj6200.github.io/scamshield/
export default defineConfig({
  base: '/scamshield/',
  plugins: [react()],
})
