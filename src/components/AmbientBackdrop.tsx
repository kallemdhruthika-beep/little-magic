import { useEffect, useRef } from 'react';

interface AmbientBackdropProps {
  fireworkTrigger: number;
  intensity?: 'calm' | 'celebration' | 'finale';
  dimmed?: boolean;
}

interface GoldenParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
  twinkleSpeed: number;
}

interface RosePetal {
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  swayPhase: number;
  swaySpeed: number;
  hue: string;
  alpha: number;
}

interface FireworkSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

const VELVET_SKY_SRC = '/src/assets/images/royal_velvet_sky_1797673999636.jpg';
const PETAL_COLORS = ['#c45f7a', '#a84764', '#de869b', '#8d3653', '#e2b87c'];
const SPARK_COLORS = ['#fff5d2', '#f5df98', '#dfba5b', '#f2a6b8', '#ffffff'];

export function AmbientBackdrop({
  fireworkTrigger,
  intensity = 'calm',
  dimmed = false,
}: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<FireworkSpark[]>([]);
  const intensityRef = useRef(intensity);
  intensityRef.current = intensity;

  const launchFirework = (width: number, height: number, count = 1) => {
    for (let b = 0; b < count; b++) {
      const cx = width * (0.14 + Math.random() * 0.72);
      const cy = height * (0.14 + Math.random() * 0.36);
      const sparkCount = 46 + Math.floor(Math.random() * 28);
      const baseColor = SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)];

      for (let i = 0; i < sparkCount; i++) {
        const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.12;
        const speed = 1.4 + Math.random() * 3.8;
        sparksRef.current.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 56 + Math.random() * 34,
          color: Math.random() > 0.35 ? baseColor : '#f5df98',
          size: 1.5 + Math.random() * 2.1,
        });
      }
    }
  };

  useEffect(() => {
    if (fireworkTrigger === 0) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const bursts = intensityRef.current === 'finale' ? 4 : 3;
    const w = window.innerWidth;
    const h = window.innerHeight;
    launchFirework(w, h, 2);
    const t1 = window.setTimeout(() => launchFirework(w, h, bursts - 1), 420);
    const t2 = window.setTimeout(() => launchFirework(w, h, 2), 920);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [fireworkTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const particles: GoldenParticle[] = Array.from({ length: 68 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.9,
      vx: (Math.random() - 0.5) * 0.18,
      vy: -(0.12 + Math.random() * 0.28),
      alpha: 0.22 + Math.random() * 0.58,
      phase: Math.random() * Math.PI * 2,
      twinkleSpeed: 0.012 + Math.random() * 0.024,
    }));

    const petals: RosePetal[] = Array.from({ length: 24 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: 6 + Math.random() * 9,
      vx: (Math.random() - 0.5) * 0.45,
      vy: 0.45 + Math.random() * 0.85,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.022,
      swayPhase: Math.random() * Math.PI * 2,
      swaySpeed: 0.012 + Math.random() * 0.018,
      hue: PETAL_COLORS[Math.floor(Math.random() * PETAL_COLORS.length)],
      alpha: 0.32 + Math.random() * 0.42,
    }));

    let rafId = 0;
    let ambientFireworkTimer = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Golden dust particles
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          p.phase += p.twinkleSpeed;
          if (p.y < -12) {
            p.y = height + 12;
            p.x = Math.random() * width;
          }
          if (p.x < -12) p.x = width + 12;
          if (p.x > width + 12) p.x = -12;
        }
        const twinkle = 0.55 + Math.sin(p.phase) * 0.45;
        const a = p.alpha * twinkle;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 223, 152, ${a.toFixed(3)})`;
        ctx.fill();
      }

      // Falling rose petals (slightly denser during celebration / finale)
      const activePetals =
        intensityRef.current === 'finale'
          ? petals.length
          : intensityRef.current === 'celebration'
            ? Math.min(petals.length, 20)
            : 13;

      for (let i = 0; i < activePetals; i++) {
        const pt = petals[i];
        if (!prefersReduced) {
          pt.swayPhase += pt.swaySpeed;
          pt.x += pt.vx + Math.sin(pt.swayPhase) * 0.48;
          pt.y += pt.vy * (intensityRef.current === 'finale' ? 1.25 : 1);
          pt.rot += pt.vrot;
          if (pt.y > height + 24) {
            pt.y = -24;
            pt.x = Math.random() * width;
          }
        }
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = pt.alpha;
        ctx.fillStyle = pt.hue;
        ctx.beginPath();
        ctx.moveTo(0, -pt.size * 0.5);
        ctx.bezierCurveTo(
          pt.size * 0.85,
          -pt.size * 0.65,
          pt.size * 0.72,
          pt.size * 0.55,
          0,
          pt.size * 0.72
        );
        ctx.bezierCurveTo(
          -pt.size * 0.72,
          pt.size * 0.55,
          -pt.size * 0.85,
          -pt.size * 0.65,
          0,
          -pt.size * 0.5
        );
        ctx.fill();
        ctx.restore();
      }

      // Automatic gentle golden fireworks during Grand Finale
      if (!prefersReduced && intensityRef.current === 'finale') {
        ambientFireworkTimer += 1;
        if (ambientFireworkTimer > 115) {
          ambientFireworkTimer = 0;
          launchFirework(width, height, 1);
        }
      }

      // Active golden firework sparks
      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += 1;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx;
        s.y += s.vy;
        s.vy += 0.045;
        s.vx *= 0.985;
        s.vy *= 0.985;
        const fade = 1 - s.life / s.maxLife;
        ctx.save();
        ctx.globalAlpha = fade * fade;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * fade, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.shadowColor = '#f5df98';
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(drawFrame);
    };

    window.addEventListener('resize', resize);
    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Generated royal velvet night sky texture */}
      <img
        src={VELVET_SKY_SRC}
        alt=""
        referrerPolicy="no-referrer"
        className="h-full w-full object-cover opacity-55 transition-opacity duration-1000"
      />
      {/* Deep royal plum vignette scrim */}
      <div
        className="absolute inset-0 transition-opacity duration-1000"
        style={{
          background:
            'radial-gradient(ellipse 75% 65% at 50% 42%, rgba(28, 12, 46, 0.35) 0%, rgba(12, 6, 20, 0.84) 72%, rgba(8, 3, 14, 0.96) 100%)',
          opacity: dimmed ? 1 : 0.88,
        }}
      />
      {/* Particles, petals & fireworks canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
