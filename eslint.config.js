import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import tseslint from 'typescript-eslint';

export default defineConfig(
  globalIgnores(['dist/', 'node_modules/']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // core/ es el dominio: no depende de Three.js, de otras capas ni del navegador.
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['three', 'three/*'], message: 'core/ no puede usar Three.js.' },
            {
              group: ['../*', '**/scenes/**', '**/input/**', '**/data/**'],
              message: 'core/ no puede importar otras capas.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'navigator', 'localStorage'].map((name) => ({
          name,
          message: 'core/ no puede usar APIs del navegador.',
        })),
      ],
    },
  },
  // Va al final para apagar las reglas de estilo que chocarían con Prettier.
  prettier,
);
