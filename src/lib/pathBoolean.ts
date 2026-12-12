import { flattenPathPoints, type CardPathItem } from './cardTemplate';

export type PathBooleanOperation = 'union' | 'intersection' | 'difference';

/**
 * Operasi boolean dua path tertutup memakai polygon-clipping (dimuat malas).
 * Mengembalikan cincin-cincin hasil sebagai daftar titik baru.
 */
export async function booleanPathRings(
  a: CardPathItem,
  b: CardPathItem,
  operation: PathBooleanOperation
): Promise<Array<Array<{ x: number; y: number }>>> {
  const pc = await import('polygon-clipping');
  const toGeom = (item: CardPathItem): Array<Array<[number, number]>> => [
    flattenPathPoints(item).map((pt) => [pt.x, pt.y] as [number, number])
  ];
  const ga = toGeom(a);
  const gb = toGeom(b);
  const result =
    operation === 'union'
      ? pc.union(ga, gb)
      : operation === 'intersection'
        ? pc.intersection(ga, gb)
        : pc.difference(ga, gb);
  const rings: Array<Array<{ x: number; y: number }>> = [];
  for (const polygon of result) {
    for (const ring of polygon) {
      let pts = ring.map(([x, y]) => ({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 }));
      if (pts.length > 1) {
        const first = pts[0];
        const last = pts[pts.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) < 0.01) pts = pts.slice(0, -1);
      }
      if (pts.length >= 3) rings.push(pts);
    }
  }
  return rings;
}
