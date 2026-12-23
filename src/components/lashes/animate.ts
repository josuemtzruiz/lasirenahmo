import { LASH_COUNT, lashPath, lidPath } from './geometry';

const BEAT = 520;
const WAVE = 16;
const GROW = 24;
const LIFT = 0.42;

/** Sube rápido y se posa despacio (0 → 1 → 0). */
const pulse = (ms: number) => (ms <= 0 || ms >= BEAT ? 0 : Math.sin(Math.PI * (ms / BEAT) ** 0.62) ** 2);

/** Aleteo en ola del SVG de <Lashes>. Solo dibuja mientras algo se mueve. */
export function animateLashes(svg: SVGSVGElement, initialProgress: number, restless: boolean) {
  const lid = svg.querySelector('[data-part="lid"]')!;
  const lashes = [...svg.querySelectorAll('[data-part="lash"]')];
  const grown = Array<number>(LASH_COUNT).fill(initialProgress);
  let target = initialProgress;
  let growFrom = 0;
  let beats: number[] = [];
  let last = 0;
  let frame = 0;
  let timer = 0;

  const draw = (now: number) => {
    const near = 1 - Math.exp(-Math.min(now - last, 50) / 130);
    last = now;
    beats = beats.filter(start => now < start + BEAT + WAVE * LASH_COUNT);
    const lift = (delay: number) => Math.max(0, ...beats.map(start => pulse(now - start - delay)));

    const open = 0.1 * lift((WAVE * LASH_COUNT) / 2);
    lid.setAttribute('d', lidPath(open));
    lashes.forEach((lash, i) => {
      if (now >= growFrom + GROW * i) grown[i] += (target - grown[i]) * near;
      lash.setAttribute('d', lashPath(i, open, LIFT * lift(WAVE * i), grown[i]));
    });
    frame = beats.length > 0 || grown.some(g => Math.abs(target - g) > 0.005) ? requestAnimationFrame(draw) : 0;
  };
  const flutter = (delays: number[]) => {
    const now = performance.now();
    beats.push(...delays.map(d => now + d));
    if (frame) return;
    last = now;
    frame = requestAnimationFrame(draw);
  };

  const rest = () => {
    timer = window.setTimeout(() => { flutter([0]); rest(); }, restless ? 950 : 3200 + Math.random() * 2600);
  };
  rest();

  return {
    /** Alarga las pestañas en ola, de un lado al otro, con un aleteo. */
    setProgress(progress: number) {
      if (progress === target) return;
      target = progress;
      growFrom = performance.now();
      flutter([0, 620]);
    },
    flutter: () => flutter([0, 620]),
    stop() {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    },
  };
}
