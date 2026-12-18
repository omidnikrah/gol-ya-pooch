/* eslint-disable @typescript-eslint/no-require-imports */
const frontendConfig = require('../frontend/eslint.config.js');

module.exports = [
  ...frontendConfig,
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      // The mobile app is a second UI on top of the web app's stores and hooks.
      '@nx/enforce-module-boundaries': [
        'error',
        {
          allow: ['@gol-ya-pooch/frontend/**'],
          depConstraints: [
            {
              sourceTag: 'scope:frontend',
              onlyDependOnLibsWithTags: ['scope:frontend', 'scope:shared'],
              bannedExternalImports: ['@nestjs/*', '@splinetool/*'],
            },
          ],
        },
      ],
    },
  },
];
