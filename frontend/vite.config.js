import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    // Keep the app shell small and let browsers cache slow-changing libraries
    // independently. Vite 8 uses Rolldown's codeSplitting groups.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              priority: 40,
            },
            {
              name: 'supabase-vendor',
              test: /node_modules[\\/]@supabase[\\/]/,
              priority: 30,
            },
            {
              name: 'motion-vendor',
              test: /node_modules[\\/](framer-motion|motion-dom|motion-utils)[\\/]/,
              priority: 20,
            },
            {
              name: 'dnd-vendor',
              test: /node_modules[\\/]@dnd-kit[\\/]/,
              priority: 15,
            },
            {
              name: 'vendor',
              test: /node_modules/,
              maxSize: 250000,
              priority: 10,
            },
          ],
        },
      },
    },
  },
})
