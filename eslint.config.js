import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: { ...globals.browser, ...globals.node },
    },
  },
  // Plus never forks Core. It consumes StarMap Core only through Core's
  // published package; reaching into a Core checkout by relative path would
  // silently turn Plus into a second copy of MIT code under a different license.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/StarMap/**', '**/01_Web/**', '**/worldgraph/**'],
              message:
                'StarMap Plus must not import StarMap Core sources by path. Use the published @starmap/core package (or PlusHost until it exists).',
            },
          ],
        },
      ],
    },
  },
])
