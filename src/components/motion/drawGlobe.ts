import { FINE_POINTER, isSmallScreen, REDUCED_MOTION } from '@/lib/motion/env';

type Vec = [number, number, number];
/** Screen x, screen y, depth, scale. */
type Projected = [number, number, number, number];

const TAU = Math.PI * 2;
const between = (list: Projected[], i: number) => list[i] as Projected;

/** Draw a slowly turning network sphere on a canvas. Returns a function that stops it. */
export function startGlobe(canvas: HTMLCanvasElement, dark: boolean): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const low = isSmallScreen() || (navigator.hardwareConcurrency || 4) <= 2;
  const line = dark ? '127,209,197' : '8,111,101';
  const node = dark ? '190,232,225' : '6,90,82';
  const dpr = Math.min(window.devicePixelRatio || 1, low ? 1.5 : 2);

  /* Evenly spread points on a sphere, joined to their nearest neighbours. */
  const count = low ? 120 : 210;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const points: { at: Vec; hub: boolean }[] = Array.from({ length: count }, (_, i) => {
    const y = 1 - (i / (count - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    return { at: [Math.cos(golden * i) * r, y, Math.sin(golden * i) * r], hub: Math.random() < 0.09 };
  });
  const limit = Math.cos(low ? 0.36 : 0.3);
  const links = new Array<number>(count).fill(0);
  const edges: [number, number][] = [];
  points.forEach(({ at: a }, i) => {
    for (let j = i + 1; j < count; j++) {
      const b = points[j]?.at;
      if (!b || a[0] * b[0] + a[1] * b[1] + a[2] * b[2] <= limit) continue;
      if ((links[i] ?? 0) >= 4 || (links[j] ?? 0) >= 4) continue;
      edges.push([i, j]);
      links[i] = (links[i] ?? 0) + 1;
      links[j] = (links[j] ?? 0) + 1;
    }
  });

  /* Two dotted orbits, tilted around the x axis. */
  const orbit = (radius: number, tilt: number): Vec[] => {
    const n = low ? 48 : 84;
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * TAU;
      const z = Math.sin(t) * radius;
      return [Math.cos(t) * radius, -z * Math.sin(tilt), z * Math.cos(tilt)];
    });
  };
  const goldOrbit = orbit(1.38, 1.15);
  const tealOrbit = orbit(1.22, -0.5);

  const randomEdge = () => Math.floor(Math.random() * edges.length);
  const packets = Array.from({ length: low ? 6 : 12 }, () => ({
    edge: randomEdge(),
    t: Math.random(),
    speed: 0.006 + Math.random() * 0.01,
  }));

  let width = 0;
  let height = 0;
  let radius = 0;
  let spin = 0.6;
  let mx = 0;
  let my = 0;
  let targetX = 0;
  let targetY = 0;
  let visible = true;
  let frame = 0;

  const resize = () => {
    ({ width, height } = canvas.getBoundingClientRect());
    canvas.width = Math.max(1, width * dpr);
    canvas.height = Math.max(1, height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    radius = Math.min(width, height) * 0.36;
  };
  const dot = (x: number, y: number, r: number, fill: string | CanvasGradient) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };

  const draw = () => {
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2;
    const cy = height / 2;
    const yaw = spin + mx * 0.5;
    const pitch = 0.32 + my * 0.25;
    const [cosY, sinY, cosX, sinX] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)];
    const project = ([px, py, pz]: Vec): Projected => {
      const x = px * cosY - pz * sinY;
      const z = px * sinY + pz * cosY;
      const depth = py * sinX + z * cosX;
      const k = 3.4 / (3.4 - depth);
      return [cx + x * radius * k, cy + (py * cosX - z * sinX) * radius * k, depth, k];
    };

    const glow = ctx.createRadialGradient(cx, cy, radius * 0.1, cx, cy, radius * 1.25);
    glow.addColorStop(0, 'rgba(127,209,197,0.20)');
    glow.addColorStop(0.6, 'rgba(8,111,101,0.06)');
    glow.addColorStop(1, 'rgba(8,111,101,0)');
    dot(cx, cy, radius * 1.3, glow);
    if (!dark) {
      /* Shaded glass body, so the sphere reads as solid. */
      const body = ctx.createRadialGradient(
        cx - radius * 0.38,
        cy - radius * 0.42,
        radius * 0.05,
        cx,
        cy,
        radius * 1.04,
      );
      body.addColorStop(0, 'rgba(255,255,255,0.75)');
      body.addColorStop(0.45, 'rgba(232,242,240,0.45)');
      body.addColorStop(1, 'rgba(8,111,101,0.16)');
      dot(cx, cy, radius * 1.02, body);
      ctx.strokeStyle = 'rgba(8,111,101,0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    tealOrbit.forEach((p) => {
      const [x, y, z, k] = project(p);
      dot(x, y, k, `rgba(${line},${(0.1 + ((z + 1.3) / 2.6) * 0.45).toFixed(3)})`);
    });
    goldOrbit.forEach((p) => {
      const [x, y, z, k] = project(p);
      dot(x, y, 1.2 * k, `rgba(184,137,59,${(0.16 + ((z + 1.4) / 2.8) * 0.5).toFixed(3)})`);
    });

    const at = points.map((p) => project(p.at));
    ctx.lineWidth = 1;
    edges.forEach(([i, j]) => {
      const a = between(at, i);
      const b = between(at, j);
      ctx.strokeStyle = `rgba(${line},${(0.05 + (((a[2] + b[2]) / 2 + 1) / 2) * 0.32).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    });
    at.forEach(([x, y, z, k], i) => {
      const front = (z + 1) / 2;
      const hub = points[i]?.hub;
      const alpha = hub ? 0.35 + front * 0.65 : 0.18 + front * 0.6;
      dot(x, y, (hub ? 2.6 : 1.4) * k, `rgba(${hub ? line : node},${alpha.toFixed(3)})`);
      if (hub && front > 0.55) {
        ctx.strokeStyle = `rgba(127,209,197,${((front - 0.55) * 1.4).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, 6 * k, 0, TAU);
        ctx.stroke();
      }
    });
    packets.forEach(({ edge, t }) => {
      const [i, j] = edges[edge] ?? [0, 0];
      const a = between(at, i);
      const b = between(at, j);
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const z = (a[2] + (b[2] - a[2]) * t + 1) / 2;
      if (z <= 0.35) return;
      const spark = ctx.createRadialGradient(x, y, 0, x, y, 7);
      spark.addColorStop(0, `rgba(127,209,197,${(z * 0.95).toFixed(3)})`);
      spark.addColorStop(1, 'rgba(127,209,197,0)');
      dot(x, y, 7, spark);
    });
  };

  const tick = () => {
    spin += 0.0024;
    mx += (targetX - mx) * 0.05;
    my += (targetY - my) * 0.05;
    packets.forEach((p) => {
      p.t += p.speed;
      if (p.t >= 1) {
        p.t = 0;
        p.edge = randomEdge();
      }
    });
    draw();
    frame = requestAnimationFrame(tick);
  };
  /* Runs only while the canvas is on screen and the tab is in front. */
  const sync = () => {
    const run = visible && !document.hidden && !REDUCED_MOTION;
    if (run) frame ||= requestAnimationFrame(tick);
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  };
  const onPointer = (e: PointerEvent) => {
    targetX = (e.clientX / window.innerWidth - 0.5) * 2;
    targetY = (e.clientY / window.innerHeight - 0.5) * 2;
  };

  const resizer = new ResizeObserver(() => {
    resize();
    draw();
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    sync();
  });
  resizer.observe(canvas);
  seen.observe(canvas);
  document.addEventListener('visibilitychange', sync);
  if (FINE_POINTER) window.addEventListener('pointermove', onPointer, { passive: true });

  return () => {
    cancelAnimationFrame(frame);
    resizer.disconnect();
    seen.disconnect();
    document.removeEventListener('visibilitychange', sync);
    window.removeEventListener('pointermove', onPointer);
  };
}
