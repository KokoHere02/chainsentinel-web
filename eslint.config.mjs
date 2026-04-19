import tsParser from '@typescript-eslint/parser'
import vueParser from 'vue-eslint-parser'

const intlRestrictedSyntaxRule = [
  'error',
  {
    selector: "NewExpression[callee.object.name='Intl'][callee.property.name='DateTimeFormat']",
    message: 'Use format helpers from src/utils/formatters.ts instead of Intl.DateTimeFormat directly.',
  },
  {
    selector: "NewExpression[callee.object.name='Intl'][callee.property.name='NumberFormat']",
    message: 'Use format helpers from src/utils/formatters.ts instead of Intl.NumberFormat directly.',
  },
]

export default [
  {
    ignores: ['dist/**', 'node_modules/**', '.codex/**', '.gemini/**'],
  },
  {
    files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      'no-restricted-syntax': intlRestrictedSyntaxRule,
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: {
      parser: vueParser,
      parserOptions: {
        parser: tsParser,
        ecmaVersion: 'latest',
        sourceType: 'module',
        extraFileExtensions: ['.vue'],
      },
    },
    rules: {
      'no-restricted-syntax': intlRestrictedSyntaxRule,
    },
  },
  {
    files: ['src/utils/formatters.ts'],
    rules: {
      'no-restricted-syntax': 'off',
    },
  },
]
