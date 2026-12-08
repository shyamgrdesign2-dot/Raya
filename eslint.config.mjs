import tsParser from '@typescript-eslint/parser'
import betterTailwindcss from 'eslint-plugin-better-tailwindcss'

export default [
  {
    ignores: ['dist/**', 'node_modules/**', '**/*.generated.ts'],
  },
  {
    files: ['src/{app,tokens,components,features,layouts,lib}/**/*.{ts,tsx}'],
    languageOptions: { parser: tsParser },
    plugins: { 'better-tailwindcss': betterTailwindcss },
    settings: {
      'better-tailwindcss': { entryPoint: 'src/app/styles/index.css', detectComponentClasses: true },
    },
    rules: {
      'no-restricted-imports': ['error', {
        paths: [
          { name: 'lucide-react', message: 'Use the Raya icon registry.' },
          { name: 'iconsax-reactjs', message: 'Use the generated Raya icon registry.' },
          { name: '@/components/ui.jsx', message: 'Compose the Raya UI primitives.' },
        ],
        patterns: [
          { group: ['@/pages/*', '**/pages/*'], message: 'Compose the feature API or a shared component.' },
          { group: ['@iconify/*', '@iconify-json/*'], message: 'Use the Raya icon registry.' },
        ],
      }],
      'better-tailwindcss/no-unknown-classes': 'error',
    },
  },
]
