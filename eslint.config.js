import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import prettier from 'eslint-config-prettier';

const layers = [
  'domain',
  'application',
  'content',
  'infrastructure',
  'presentation',
  'composition',
];

function restrictLayers(source, allowed) {
  const forbidden = layers.filter((layer) => !allowed.includes(layer));

  return {
    files: [`src/${source}/**/*.{ts,tsx}`],

    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: forbidden.map((layer) => ({
            group: [`@${layer}`, `@${layer}/*`, `@${layer}/**`],

            message: `${source} must not depend on ${layer}.`,
          })),
        },
      ],
    },
  };
}

export default [
  {
    ignores: [
      'dist/**',
      'node_modules/**',
      'references/**',
      // Accepted standalone design archive, including its inline browser bundle.
      '.local-data/phase-3.5-a/**',
      'coverage/**',
      '.git/**',
    ],
  },

  js.configs.recommended,

  ...tseslint.configs.recommended,

  {
    files: ['src/**/*.{ts,tsx}'],

    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
    },
  },

  {
    files: [
      '*.config.js',
      '*.config.ts',
      'tests/**/*.{ts,tsx}',
      'tooling/**/*.ts',
    ],

    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.node,
    },
  },

  {
    files: ['src/**/*.{ts,tsx}'],

    plugins: {
      'react-hooks': reactHooks,
    },

    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
    },
  },

  {
    files: ['src/**/*.tsx'],

    plugins: {
      'react-refresh': reactRefresh,
    },

    rules: {
      'react-refresh/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
        },
      ],
    },
  },

  {
    files: ['**/*.{ts,tsx}'],

    rules: {
      '@typescript-eslint/no-explicit-any': 'error',

      '@typescript-eslint/consistent-type-imports': [
        'error',
        {
          prefer: 'type-imports',
          fixStyle: 'separate-type-imports',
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

      'no-debugger': 'error',
      'no-var': 'error',
      'prefer-const': 'error',
      eqeqeq: ['error', 'always'],
    },
  },

  restrictLayers('domain', ['domain']),

  restrictLayers('application', ['application', 'domain']),

  restrictLayers('content', ['content', 'domain']),

  restrictLayers('infrastructure', [
    'infrastructure',
    'application',
    'domain',
    'content',
  ]),

  restrictLayers('presentation', ['presentation', 'application', 'domain']),

  {
    files: ['src/domain/**/*.{ts,tsx}'],

    rules: {
      'no-restricted-globals': [
        'error',

        {
          name: 'window',
          message: 'Domain logic must remain browser-independent.',
        },

        {
          name: 'document',
          message: 'Domain logic must remain browser-independent.',
        },

        {
          name: 'localStorage',
          message: 'Use an application persistence port.',
        },

        {
          name: 'sessionStorage',
          message: 'Use an application persistence port.',
        },

        {
          name: 'indexedDB',
          message: 'Use an application persistence port.',
        },

        {
          name: 'fetch',
          message: 'Network access belongs outside the domain.',
        },
      ],

      'no-restricted-syntax': [
        'error',

        {
          selector:
            "CallExpression[callee.object.name='Math'][callee.property.name='random']",

          message: 'Domain randomness must be supplied explicitly.',
        },

        {
          selector:
            "CallExpression[callee.object.name='Date'][callee.property.name='now']",

          message: 'Domain time must be supplied explicitly.',
        },

        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",

          message: 'Domain time must be supplied explicitly.',
        },
      ],
    },
  },

  prettier,
];
