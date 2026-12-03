import { fileURLToPath } from 'node:url';

import js from '@eslint/js';
import pluginRouter from '@tanstack/eslint-plugin-router';
import vitest from '@vitest/eslint-plugin';
import prettier from 'eslint-config-prettier/flat';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import simpleImportSort from 'eslint-plugin-simple-import-sort';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const sourceFiles = ['**/*.{ts,tsx}'];
const testFiles = ['**/*.test.{ts,tsx}'];
const nodeFiles = ['vite.config.ts', 'eslint.config.mts', 'scripts/**/*.ts'];
// Playwright suite, removed in Phase 6. It is in no tsconfig, so it is linted without types.
const e2eFiles = ['e2e/**/*.ts'];
// Temporary: code that Phases 3 and 4 delete or rewrite keeps the rules it had before
// (recommended, without type information).
// Remove this list, and the 'typescript-legacy' block, when it is empty.
const legacyFiles = [
  'scripts/extract-sprites.ts',
  'scripts/generate-sprites.ts',
  'src/components/Globe/**',
  'src/components/Map/**',
  'src/components/SvgIcon/**',
  'src/lib/arcgis/components/**',
  'src/lib/arcgis/contexts/**',
  'src/lib/arcgis/hooks/**',
  'src/lib/arcgis/typings/**',
  'src/lib/arcgis/util/**',
  'src/lib/config/**',
  'src/lib/helpers/**',
  'src/lib/hooks/**',
  'src/routes/**',
];

const typeAware = {
  globals: globals.browser,
  parserOptions: {
    projectService: true,
    tsconfigRootDir: import.meta.dirname,
  },
};

export default defineConfig([
  includeIgnoreFile(fileURLToPath(new URL('.gitignore', import.meta.url))),
  {
    name: 'ignores',
    ignores: ['public/arcgis/**', 'styled-system/**', 'src/routeTree.gen.ts', 'tmp/**'],
  },
  {
    name: 'typescript',
    files: sourceFiles,
    ignores: legacyFiles,
    extends: [js.configs.recommended, tseslint.configs.strictTypeChecked],
    languageOptions: typeAware,
    rules: {
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
      // ArcGIS SDK classes extend intersection-typed mixin superclasses, which
      // this rule cannot trace, so it rejects every SDK object passed to the SDK.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
  {
    name: 'typescript-legacy',
    files: legacyFiles,
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    name: 'node',
    files: nodeFiles,
    languageOptions: { globals: globals.node },
  },
  {
    name: 'e2e',
    files: e2eFiles,
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },
  {
    name: 'react',
    files: sourceFiles,
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
  },
  {
    name: 'react-conventions',
    files: sourceFiles,
    ignores: legacyFiles,
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector:
            "ImportDeclaration[source.value='react'] > :matches(ImportSpecifier, ImportDefaultSpecifier)",
          message: "Use a namespace import: import * as React from 'react'.",
        },
        {
          selector: "TSQualifiedName[left.name='React'][right.name='FC']",
          message: 'Use a function declaration with an explicit return type instead of React.FC.',
        },
      ],
    },
  },
  {
    name: 'router',
    files: sourceFiles,
    extends: [pluginRouter.configs['flat/recommended']],
  },
  {
    // Correctness only: prettier-plugin-tailwindcss orders and wraps classes.
    name: 'tailwind',
    files: sourceFiles,
    extends: [betterTailwindcss.configs.correctness],
    settings: {
      'better-tailwindcss': {
        entryPoint: 'src/styles/index.css',
      },
    },
    rules: {
      // Plain CSS classes from src/styles, kept outside Tailwind's layers.
      'better-tailwindcss/no-unknown-classes': [
        'error',
        { ignore: ['^map-container$', '^progress-circle$', '^scale-control$'] },
      ],
    },
  },
  {
    name: 'imports',
    files: sourceFiles,
    plugins: {
      'simple-import-sort': simpleImportSort,
    },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
    },
  },
  {
    name: 'tests',
    files: testFiles,
    plugins: {
      vitest,
    },
    rules: {
      ...vitest.configs.recommended.rules,
    },
  },
  prettier,
]);
