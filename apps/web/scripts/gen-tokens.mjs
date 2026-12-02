/**
 * Genera src/styles/tokens.css desde @impulsove/shared/tokens (fuente única de diseño).
 * Node ≥ 22.18 ejecuta TypeScript con type stripping, así que importamos el .ts directamente.
 * Se ejecuta en predev / prebuild.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { darkTheme, lightTheme, radii, palette } from '../../../packages/shared/src/tokens.ts';
import { SPORT_LIST } from '../../../packages/shared/src/sports.ts';

const kebab = (s) => s.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
const vars = (obj, prefix) => Object.entries(obj).map(([k, v]) => `  --${prefix}${kebab(k)}: ${v};`).join('\n');

const css = `/* ⚠️ Generado por scripts/gen-tokens.mjs desde packages/shared/src/tokens.ts — no editar a mano. */
:root,
[data-theme='dark'] {
${vars(darkTheme, 'rv-')}
  color-scheme: dark;
}

[data-theme='light'] {
${vars(lightTheme, 'rv-')}
  color-scheme: light;
}

:root {
${SPORT_LIST.map((s) => `  --rv-sport-${s.slug}: ${s.color};`).join('\n')}
${Object.entries(radii).map(([k, v]) => `  --rv-radius-${k}: ${v}px;`).join('\n')}
  --rv-whatsapp: ${palette.whatsapp};
}
`;

const out = fileURLToPath(new URL('../src/styles/tokens.css', import.meta.url));
writeFileSync(out, css);
console.log('tokens.css generado');
