import js from '@eslint/js';
import next from '@next/eslint-plugin-next';
import { defineConfig, globalIgnores } from 'eslint/config';
import love from 'eslint-config-love';
import prettier from 'eslint-config-prettier/flat';
import jest from 'eslint-plugin-jest';
import jsxA11Y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    '**/next-env.d.ts',
    '**/next.config.js',
    '**/aws-exports.js',
    '.next/',
    '.amplify/',
    'src/lib/ar.js/',
    'src/lib/XR8/',
    'src/interfaces/XR8.d.ts',
  ]),
  {
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  {
    languageOptions: {
      globals: globals.browser,

      parserOptions: {
        ecmaVersion: 'latest',
        sourceType: 'module',
        tsconfigRootDir: '.',
        project: ['./tsconfig.json'],
      },
    },
  },
  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  love,
  jsxA11Y.flatConfigs.recommended,
  react.configs.flat.recommended,
  react.configs.flat['jsx-runtime'],
  reactHooks.configs['recommended-latest'],
  {
    files: [
      'src/**/__tests__/**/*.{js,jsx,ts,tsx}',
      'src/**/*.{test,spec}.{js,jsx,ts,tsx}',
    ],

    plugins: {
      jest,
    },

    rules: {
      ...jest.configs['flat/recommended'].rules,
      ...jest.configs['flat/style'].rules,
    },

    languageOptions: {
      globals: jest.environments.globals.globals,
    },
  },
  {
    plugins: {
      '@next/next': next,
    },
    rules: {
      ...next.configs.recommended.rules,
      ...next.configs['core-web-vitals'].rules,
    },
  },
  prettier,
  {
    rules: {
      'padding-line-between-statements': [
        'error',
        {
          blankLine: 'always',
          prev: '*',
          next: 'return',
        },
      ],

      '@typescript-eslint/consistent-type-definitions': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      '@typescript-eslint/explicit-module-boundary-types': 'error',

      '@typescript-eslint/no-misused-promises': [
        'error',
        {
          checksVoidReturn: false,
        },
      ],

      '@typescript-eslint/no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
        },
      ],

      '@typescript-eslint/triple-slash-reference': [
        'error',
        {
          types: 'always',
        },
      ],

      'import/extensions': [
        'error',
        {
          ignorePackages: true,

          pattern: {
            js: 'ignorePackages',
            jsx: 'never',
            ts: 'never',
            tsx: 'never',
            css: 'ignorePackages',
            json: 'always',
          },
        },
      ],

      'import/order': [
        'error',
        {
          groups: [
            'builtin',
            'external',
            'internal',
            'parent',
            'sibling',
            'object',
            'index',
          ],

          pathGroups: [
            {
              pattern: '{react,react-dom/**}',
              group: 'builtin',
              position: 'before',
            },
            {
              pattern: '{[A-Z]*,**/[A-Z]*}',
              group: 'internal',
              position: 'after',
            },
            {
              pattern: './**.module.css',
              group: 'index',
              position: 'after',
            },
          ],

          pathGroupsExcludedImportTypes: ['builtin'],

          alphabetize: {
            order: 'asc',
          },
        },
      ],
      'react/display-name': 'off',

      'no-console': ['error', { allow: ['warn', 'error'] }],
      '@typescript-eslint/no-magic-numbers': 'off',
      '@typescript-eslint/no-unsafe-type-assertion': 'off',
      '@typescript-eslint/prefer-destructuring': [
        'error',
        {
          object: true,
          array: true,
        },
        {
          enforceForRenamedProperties: false,
        },
      ],
    },
  },
  {
    files: ['**/*.tsx', '**/*.jsx'],
    rules: {
      'react/prop-types': 'off',
    },
  },
  {
    files: ['**/*.js', '**/*.jsx'],
    extends: [tseslint.configs.disableTypeChecked],
    rules: {
      '@typescript-eslint/explicit-module-boundary-types': 'off',
    },
  },
]);
