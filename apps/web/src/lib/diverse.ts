/**
 * Elige `n` eventos priorizando un deporte distinto cada vez (luego completa con el resto) y los
 * devuelve por fecha. Sin esto, la landing mostraría solo el deporte con más partidos próximos.
 */
export function pickDiverse<T extends { sport_slug: string; starts_at: string }>(rows: T[], n: number): T[] {
  const seen = new Set<string>();
  const first: T[] = [];
  const rest: T[] = [];
  for (const row of rows) {
    if (seen.has(row.sport_slug)) {
      rest.push(row);
    } else {
      seen.add(row.sport_slug);
      first.push(row);
    }
  }
  return [...first, ...rest].slice(0, n).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
}
