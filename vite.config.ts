import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Two jobs, one config:
//  - `vite` / `vite preview` serve the React dev harness in index.html (src/dev/**).
//  - `vite build` produces the library bundle from src/index.ts; the harness is
//    not part of it, and React is left external so the host app supplies it.
export default defineConfig({
  plugins: [react()],
  build: {
    lib: {
      entry: 'src/index.ts',
      formats: ['es'],
      fileName: 'starmap-plus',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
    },
    sourcemap: true,
  },
})
