import es6 from '@cto.af/eslint-config/es6.js';
import jsdoc from '@cto.af/eslint-config/jsdoc.js';
import json from '@cto.af/eslint-config/json.js';
import jts from '@cto.af/eslint-config/jsdoc_ts.js';
import markdown from '@cto.af/eslint-config/markdown.js';
import ts from '@cto.af/eslint-config/ts.js';

ts[1].settings.n.typescriptExtensionMap = [
  ['.js', '.js'],
  ['.ts', '.ts'],
];

export default [
  {
    ignores: [
      '**/*.d.ts',
      'lib/**',
      'docs/**',
      'benchmarks/results.json',
    ],
  },
  ...es6,
  ...ts,
  ...jsdoc,
  ...json,
  ...jts,
  ...markdown,
  {
    files: ['benchmarks/**/*.ts'],
    settings: {n: {version: '>=26.9.0'}},
  },
];
