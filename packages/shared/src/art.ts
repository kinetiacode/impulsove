/**
 * Arte generativo de portadas (diseño propio, sin fotos de terceros).
 * Determinista por semilla: la misma edición tiene la misma portada en app, web y OG.
 */

/** PRNG determinista (FNV-1a + mezcla xorshift). Devuelve números en [0, 1). */
export function seededRandom(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Curvas de nivel suaves (estética topográfica / perfil de ruta) en un viewBox 0–100. */
export function contourPaths(seed: string, lines = 9): string[] {
  const rand = seededRandom(seed);
  const paths: string[] = [];
  const amp = 6 + rand() * 6;
  const freq = 1.2 + rand() * 1.4;
  const phase = rand() * Math.PI * 2;
  for (let i = 0; i < lines; i++) {
    const y0 = 8 + (i * 84) / (lines - 1);
    const localPhase = phase + i * 0.35;
    let d = '';
    for (let x = -5; x <= 105; x += 5) {
      const y = y0 + Math.sin((x / 100) * Math.PI * freq + localPhase) * amp * (0.6 + (i % 3) * 0.2);
      d += `${x === -5 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    paths.push(d.trim());
  }
  return paths;
}

/** Opacidad de trazo por línea (patrón 0.10 / 0.16 / 0.22). */
export function contourOpacity(index: number): number {
  return 0.1 + (index % 3) * 0.06;
}

/** "#RRGGBB" → "rgba(r,g,b,a)". */
export function hexToRgba(hex: string, alpha: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
