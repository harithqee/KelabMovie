// Builds public/favicon.svg: a pink soap bar with the stacked KELAB / MOVIE wordmark.
// The Anton font is embedded (base64) because a favicon can't load the page's web fonts.
// Run: node scripts/make-favicon.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = readFileSync(join(root, 'node_modules/@fontsource/anton/files/anton-latin-400-normal.woff2')).toString('base64');

const c = {
  top: '#e3869f', // soap face
  side: '#6e3a50', // underside / depth and letter shadow
  edge: '#f2a9bd', // lighter rim along the top edge
  letters: '#fde2ef',
  glint: '#ffffff',
};

// Letters with a single dark shadow. At tab size (16-32px) a thick extruded shadow
// smears into the letters, so it's kept to one short offset.
const word = (text, x, y, size) =>
  `<text x="${x + 1.3}" y="${y + 1.3}" font-size="${size}" fill="${c.side}">${text}</text>` +
  `<text x="${x}" y="${y}" font-size="${size}" fill="${c.letters}" stroke="${c.letters}" stroke-width="0.5" stroke-linejoin="round">${text}</text>`;

// The bar fills almost the whole square and is only slightly tilted, so the
// lettering can be as large as possible and still read in a browser tab.
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<style>@font-face{font-family:'KMAnton';src:url(data:font/woff2;base64,${font}) format('woff2');}text{font-family:'KMAnton',Impact,sans-serif;text-anchor:middle;}</style>
<g transform="rotate(-7 32 32)">
  <rect x="1" y="12" width="62" height="45" rx="8" fill="${c.side}"/>
  <rect x="1" y="7" width="62" height="45" rx="8" fill="${c.top}"/>
  <path d="M6 9.8 Q32 8.2 58 9.8" fill="none" stroke="${c.edge}" stroke-width="1.4" stroke-linecap="round"/>
  <circle cx="5.5" cy="13" r="1.5" fill="${c.glint}"/>
  <ellipse cx="46" cy="50" rx="3" ry="0.7" fill="${c.glint}"/>
  <g transform="translate(32 30) skewY(-5) translate(-32 -30)">
    ${word('KELAB', 32.5, 27, 17)}
    ${word('MOVIE', 32, 47.5, 22)}
  </g>
</g>
</svg>
`;

writeFileSync(join(root, 'public/favicon.svg'), svg);
console.log(`Wrote public/favicon.svg (${(svg.length / 1024).toFixed(1)} KB)`);
