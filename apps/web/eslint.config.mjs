import { FlatCompat } from '@eslint/eslintrc';

const compat = new FlatCompat({ baseDirectory: import.meta.dirname });

export default [
  // `next lint` only scanned app, components, lib and similar folders; keep tool configs and one-off scripts out of scope.
  { ignores: ['.next/**', 'node_modules/**', 'next-env.d.ts', 'jest.config.js', '*.mjs'] },
  ...compat.extends('next/core-web-vitals', 'next/typescript'),
];
