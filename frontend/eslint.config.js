import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    rules: {
      // These providers intentionally colocate their hook with the provider.
      'react-refresh/only-export-components': 'off',
      // Several data-loading effects deliberately reset stale view state before
      // starting a request. This is synchronization, not derived render state.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
])
