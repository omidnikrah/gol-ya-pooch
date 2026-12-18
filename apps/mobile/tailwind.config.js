/* eslint-disable @typescript-eslint/no-require-imports */
const { join } = require('path');

/** @type {import('tailwindcss').Config} */
module.exports = {
  presets: [require('../frontend/tailwind.config.js')],
  content: [
    join(__dirname, 'src/**/*.{ts,tsx}'),
    join(__dirname, '../frontend/src/**/*.{ts,tsx}'),
  ],
};
