export interface SampleScene {
  id: string;
  name: string;
  category: string;
  description: string;
  render: (ctx: CanvasRenderingContext2D, w: number, h: number, time: number) => void;
}

export const SAMPLE_SCENES: SampleScene[] = [
  {
    id: 'salt-desert-moon',
    name: 'White Salt Desert Moon',
    category: 'Landscape',
    description: 'Moonlit starry sky over geometric salt flats with a warm campfire',
    render(ctx, w, h, t) {
      // Deep night sky
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.56);
      sky.addColorStop(0, '#02040a');
      sky.addColorStop(0.6, '#0a1222');
      sky.addColorStop(1, '#1c2b42');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Stars
      for (let i = 0; i < 85; i++) {
        const sx = ((i * 197.3) % 1) * w;
        const sy = ((i * 83.7) % 1) * h * 0.48;
        const twinkle = 0.45 + 0.55 * Math.sin(t * 2.2 + i * 1.7);
        const r = (i % 7 === 0 ? 2.1 : 1.1) * (w / 900);
        ctx.fillStyle = `rgba(235, 244, 255, ${twinkle * 0.9})`;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(0.8, r), 0, Math.PI * 2);
        ctx.fill();
      }

      // Full moon + halo
      const mx = w * 0.76;
      const my = h * 0.22;
      const mr = Math.min(w, h) * 0.11;
      const halo = ctx.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3.4);
      halo.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      halo.addColorStop(0.28, 'rgba(220, 235, 255, 0.45)');
      halo.addColorStop(0.6, 'rgba(130, 170, 225, 0.14)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, mr * 3.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();

      // Distant mountains
      const horizon = h * 0.54;
      ctx.fillStyle = '#0e1726';
      ctx.beginPath();
      ctx.moveTo(0, horizon);
      for (let x = 0; x <= w; x += w / 28) {
        const ridge =
          Math.sin(x * 0.011 + 1.2) * h * 0.045 +
          Math.cos(x * 0.027) * h * 0.022;
        ctx.lineTo(x, horizon - Math.abs(ridge) - h * 0.01);
      }
      ctx.lineTo(w, horizon);
      ctx.closePath();
      ctx.fill();

      // White salt flats ground
      const ground = ctx.createLinearGradient(0, horizon, 0, h);
      ground.addColorStop(0, '#4f627a');
      ground.addColorStop(0.25, '#9cb2ca');
      ground.addColorStop(0.65, '#d8e3ef');
      ground.addColorStop(1, '#ffffff');
      ctx.fillStyle = ground;
      ctx.fillRect(0, horizon, w, h - horizon);

      // Perspective geometric salt-crust ridges
      ctx.strokeStyle = 'rgba(20, 32, 48, 0.42)';
      ctx.lineWidth = Math.max(1.2, w / 550);
      const vpX = w * 0.52;
      const vpY = horizon;
      for (let i = -10; i <= 10; i++) {
        ctx.beginPath();
        ctx.moveTo(vpX + i * w * 0.018, vpY);
        ctx.lineTo(vpX + i * w * 0.24, h);
        ctx.stroke();
      }
      for (let row = 1; row <= 10; row++) {
        const frac = Math.pow(row / 10, 1.85);
        const y = horizon + frac * (h - horizon);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      // Moon reflection shimmer on salt flat
      const refl = ctx.createRadialGradient(mx, horizon + (h - horizon) * 0.45, 5, mx, horizon + (h - horizon) * 0.45, w * 0.28);
      refl.addColorStop(0, 'rgba(255,255,255,0.65)');
      refl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = refl;
      ctx.fillRect(0, horizon, w, h - horizon);

      // Warm flickering campfire in lower center foreground
      const fx = w * 0.48;
      const fy = h * 0.84;
      const flicker = 0.88 + 0.24 * Math.sin(t * 7.5) * Math.cos(t * 4.3);
      const fireGlow = ctx.createRadialGradient(fx, fy, 4, fx, fy, Math.min(w, h) * 0.16 * flicker);
      fireGlow.addColorStop(0, 'rgba(255, 240, 180, 1)');
      fireGlow.addColorStop(0.25, 'rgba(255, 145, 35, 0.9)');
      fireGlow.addColorStop(0.6, 'rgba(235, 65, 15, 0.38)');
      fireGlow.addColorStop(1, 'rgba(235, 65, 15, 0)');
      ctx.fillStyle = fireGlow;
      ctx.beginPath();
      ctx.arc(fx, fy, Math.min(w, h) * 0.16 * flicker, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'solar-eclipse',
    name: 'Solar Eclipse Corona',
    category: 'Cosmos',
    description: 'Glowing solar corona ring pulsing against deep space',
    render(ctx, w, h, t) {
      ctx.fillStyle = '#030306';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const baseR = Math.min(w, h) * 0.24;

      // Rotating corona flares
      for (let i = 0; i < 6; i++) {
        const ang = t * 0.35 + (i * Math.PI) / 3;
        const fx = cx + Math.cos(ang) * baseR * 0.22;
        const fy = cy + Math.sin(ang) * baseR * 0.22;
        const g = ctx.createRadialGradient(fx, fy, baseR * 0.7, fx, fy, baseR * 2.2);
        g.addColorStop(0, 'rgba(255, 220, 150, 0.42)');
        g.addColorStop(0.35, 'rgba(255, 110, 40, 0.24)');
        g.addColorStop(0.7, 'rgba(120, 35, 140, 0.08)');
        g.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(fx, fy, baseR * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Bright ring
      const ring = ctx.createRadialGradient(cx, cy, baseR * 0.88, cx, cy, baseR * 1.45);
      ring.addColorStop(0, 'rgba(0,0,0,0)');
      ring.addColorStop(0.2, 'rgba(255, 245, 215, 0.95)');
      ring.addColorStop(0.45, 'rgba(255, 165, 65, 0.75)');
      ring.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ring;
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 1.45, 0, Math.PI * 2);
      ctx.fill();

      // Dark moon disk
      ctx.fillStyle = '#020205';
      ctx.beginPath();
      ctx.arc(cx, cy, baseR * 0.94, 0, Math.PI * 2);
      ctx.fill();

      // Diamond ring glint
      const gx = cx + Math.cos(t * 0.6 - 0.7) * baseR * 0.96;
      const gy = cy + Math.sin(t * 0.6 - 0.7) * baseR * 0.96;
      const glint = ctx.createRadialGradient(gx, gy, 2, gx, gy, baseR * 0.65);
      glint.addColorStop(0, '#ffffff');
      glint.addColorStop(0.25, 'rgba(255, 240, 200, 0.85)');
      glint.addColorStop(1, 'rgba(255, 180, 90, 0)');
      ctx.fillStyle = glint;
      ctx.beginPath();
      ctx.arc(gx, gy, baseR * 0.65, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'cyber-grid',
    name: 'Synthwave Horizon',
    category: 'Retro',
    description: 'Neon sun over a scrolling perspective grid',
    render(ctx, w, h, t) {
      const horizon = h * 0.56;
      const sky = ctx.createLinearGradient(0, 0, 0, horizon);
      sky.addColorStop(0, '#070316');
      sky.addColorStop(0.55, '#2b0b4e');
      sky.addColorStop(1, '#c0266e');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, horizon);

      // Striped retro sun
      const sx = w * 0.5;
      const sy = horizon - Math.min(w, h) * 0.08;
      const sr = Math.min(w, h) * 0.22;
      const sunGrad = ctx.createLinearGradient(sx, sy - sr, sx, sy + sr);
      sunGrad.addColorStop(0, '#fff59d');
      sunGrad.addColorStop(0.45, '#ff8a3d');
      sunGrad.addColorStop(1, '#ec4899');
      ctx.save();
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = sunGrad;
      ctx.fillRect(sx - sr, sy - sr, sr * 2, sr * 2);
      // Horizontal retro slices
      ctx.fillStyle = '#2b0b4e';
      for (let i = 0; i < 6; i++) {
        const sliceY = sy + sr * 0.08 + i * sr * 0.15;
        ctx.fillRect(sx - sr, sliceY, sr * 2, sr * (0.025 + i * 0.012));
      }
      ctx.restore();

      // Ground plane
      const ground = ctx.createLinearGradient(0, horizon, 0, h);
      ground.addColorStop(0, '#1a0633');
      ground.addColorStop(1, '#04010c');
      ctx.fillStyle = ground;
      ctx.fillRect(0, horizon, w, h - horizon);

      // Scrolling neon grid
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = Math.max(1.5, w / 420);
      for (let i = -12; i <= 12; i++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + i * w * 0.03, horizon);
        ctx.lineTo(w * 0.5 + i * w * 0.22, h);
        ctx.stroke();
      }
      const scroll = (t * 0.8) % 1;
      for (let i = 0; i < 12; i++) {
        const frac = Math.pow((i + scroll) / 12, 2.0);
        const y = horizon + frac * (h - horizon);
        ctx.strokeStyle = `rgba(236, 72, 153, ${0.25 + frac * 0.75})`;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
  },
  {
    id: 'torus-orb',
    name: '3D Chromatic Orb',
    category: '3D Solid',
    description: 'Orbiting illuminated 3D sphere and ring geometry',
    render(ctx, w, h, t) {
      ctx.fillStyle = '#05060a';
      ctx.fillRect(0, 0, w, h);

      const cx = w * 0.5;
      const cy = h * 0.5;
      const r = Math.min(w, h) * 0.28;

      // Ambient glow
      const glow = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r * 2.1);
      glow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
      glow.addColorStop(0.5, 'rgba(139, 92, 246, 0.16)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      // Orbiting tilted rings
      ctx.save();
      ctx.translate(cx, cy);
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate(t * (0.4 + k * 0.2) + k * 1.05);
        ctx.scale(1, 0.35 + 0.15 * Math.sin(t + k));
        ctx.strokeStyle = k === 0 ? '#38bdf8' : k === 1 ? '#f472b6' : '#facc15';
        ctx.lineWidth = Math.max(4, r * 0.08);
        ctx.beginPath();
        ctx.arc(0, 0, r * (1.28 + k * 0.14), 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();

      // Main 3D shaded sphere
      const lx = cx - r * 0.35 * Math.cos(t * 0.7);
      const ly = cy - r * 0.35 * Math.sin(t * 0.7);
      const sphere = ctx.createRadialGradient(lx, ly, r * 0.08, cx, cy, r);
      sphere.addColorStop(0, '#ffffff');
      sphere.addColorStop(0.28, '#7dd3fc');
      sphere.addColorStop(0.62, '#4f46e5');
      sphere.addColorStop(0.92, '#1e1b4b');
      sphere.addColorStop(1, '#090915');
      ctx.fillStyle = sphere;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  {
    id: 'aurora-peaks',
    name: 'Aurora Peaks',
    category: 'Landscape',
    description: 'Flowing northern lights ribbons above alpine silhouettes',
    render(ctx, w, h, t) {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#020612');
      bg.addColorStop(0.65, '#071b2e');
      bg.addColorStop(1, '#0b1420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Flowing aurora curtains
      for (let band = 0; band < 4; band++) {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const grad = ctx.createLinearGradient(0, h * 0.05, 0, h * 0.68);
        grad.addColorStop(0, 'rgba(34, 211, 238, 0)');
        grad.addColorStop(0.35, band % 2 === 0 ? 'rgba(52, 211, 153, 0.55)' : 'rgba(167, 139, 250, 0.45)');
        grad.addColorStop(0.75, 'rgba(16, 185, 129, 0.2)');
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;

        ctx.beginPath();
        ctx.moveTo(0, h * 0.65);
        for (let x = 0; x <= w; x += w / 40) {
          const y =
            h * (0.18 + band * 0.06) +
            Math.sin(x * 0.008 + t * (0.9 + band * 0.2) + band) * h * 0.1 +
            Math.cos(x * 0.017 - t * 0.6) * h * 0.04;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h * 0.72);
        ctx.lineTo(0, h * 0.72);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Snow-lit mountain layers
      const layers = [
        { y: 0.62, amp: 0.14, freq: 0.007, col: '#13273d' },
        { y: 0.74, amp: 0.12, freq: 0.011, col: '#0b1726' },
        { y: 0.86, amp: 0.07, freq: 0.016, col: '#050a12' },
      ];
      layers.forEach((l, idx) => {
        ctx.fillStyle = l.col;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += w / 36) {
          const ridge =
            Math.abs(Math.sin(x * l.freq + idx * 2.1)) * h * l.amp +
            Math.cos(x * l.freq * 2.3 + idx) * h * l.amp * 0.35;
          ctx.lineTo(x, h * l.y - ridge);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
      });
    },
  },
  {
    id: 'plasma-wave',
    name: 'Plasma Nebula',
    category: 'Abstract',
    description: 'Smooth interfering wave fields for testing ASCII density ramps',
    render(ctx, w, h, t) {
      ctx.fillStyle = '#06060b';
      ctx.fillRect(0, 0, w, h);

      const blobs = [
        { x: 0.3 + 0.2 * Math.sin(t * 0.7), y: 0.35 + 0.18 * Math.cos(t * 0.9), r: 0.45, c: 'rgba(244, 63, 94, 0.85)' },
        { x: 0.7 + 0.18 * Math.cos(t * 0.8), y: 0.4 + 0.2 * Math.sin(t * 0.6), r: 0.48, c: 'rgba(56, 189, 248, 0.85)' },
        { x: 0.5 + 0.22 * Math.sin(t * 0.5 + 2), y: 0.68 + 0.16 * Math.cos(t * 0.7), r: 0.46, c: 'rgba(250, 204, 21, 0.8)' },
        { x: 0.5 + 0.16 * Math.cos(t * 1.1), y: 0.5 + 0.16 * Math.sin(t * 1.0), r: 0.36, c: 'rgba(168, 85, 247, 0.8)' },
      ];

      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const minDim = Math.min(w, h);
      for (const b of blobs) {
        const g = ctx.createRadialGradient(b.x * w, b.y * h, 0, b.x * w, b.y * h, b.r * minDim);
        g.addColorStop(0, b.c);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      }
      ctx.restore();
    },
  },
];

export function getSampleScene(id?: string): SampleScene {
  return SAMPLE_SCENES.find((s) => s.id === id) || SAMPLE_SCENES[0];
}
