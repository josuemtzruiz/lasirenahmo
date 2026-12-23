/** Dibujo del párpado y las pestañas. Todo sale de dos números: qué tan abierto está (0 a 1) y qué tan largas van las pestañas (0 a 1). */

export const LASH_COUNT = 21;

type Point = [number, number];
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const n = (value: number) => value.toFixed(1);

const INNER: Point = [16, 72];
const OUTER: Point = [188, 60];

/** Puntos de control del párpado de arriba: abierto va al techo, cerrado descansa sobre el de abajo. */
const lid = (open: number): [Point, Point] => [[lerp(62, 58, open), lerp(105, 22, open)], [lerp(142, 138, open), lerp(97, 10, open)]];

export const lidPath = (open: number) => {
  const [a, b] = lid(open);
  return `M${INNER[0]} ${INNER[1]} C${n(a[0])} ${n(a[1])} ${n(b[0])} ${n(b[1])} ${OUTER[0]} ${OUTER[1]}`;
};

/** Una pestaña: gruesa en la raíz, fina en la punta. `tipOpen` mueve solo la punta: así aletea sin que se abra el párpado. */
export function lashPath(i: number, open: number, tipOpen: number, grown: number): string {
  const t = 0.05 + (0.93 * i) / (LASH_COUNT - 1);
  const [a, b] = lid(open);
  const at = (k: 0 | 1) => (1 - t) ** 3 * INNER[k] + 3 * (1 - t) ** 2 * t * a[k] + 3 * (1 - t) * t ** 2 * b[k] + t ** 3 * OUTER[k];
  const x = at(0);
  const y = at(1);
  // Más largas hacia afuera y con picos desiguales, como un set híbrido.
  const length = (24 + 27 * Math.sin(Math.PI * (0.12 + 0.62 * t))) * [1, 1.14, 0.84][i % 3] * lerp(0.5, 1.12, grown);
  const lean = (lerp(-42, 62, t) * Math.PI) / 180;
  const width = lerp(1.2, 2.5, grown);
  // Abierto apuntan arriba; a medio cerrar vienen hacia ti (se ven cortas); cerrado caen.
  const rise = (o: number) => -Math.cos(lean) * length * lerp(-0.85, 1, o);
  const out = Math.sin(lean) * length;
  const [cx, cy] = [x + out * 0.2, y + rise(open) * 0.68];
  return `M${n(x - width)} ${n(y + 0.6)} Q${n(cx - width * 0.6)} ${n(cy)} ${n(x + out * 1.1)} ${n(y + rise(tipOpen))} Q${n(cx + width * 0.6)} ${n(cy)} ${n(x + width)} ${n(y + 0.6)}Z`;
}

