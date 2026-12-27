import { motion, useScroll, useTransform } from 'framer-motion';
import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useThemeStore } from '../store/useThemeStore.js';

function getPageTheme(pathname) {
  if (pathname.startsWith('/genie')) {
    return {
      mode: 'ai',
      wavePrimary: '255, 107, 53',
      waveSecondary: '255, 159, 67',
      orbPrimary: 'rgba(255, 107, 53, 0.14)',
      orbSecondary: 'rgba(255, 184, 107, 0.18)',
      foods: ['🍛', '✨', '🍜', '🥗', '🍲', '🌶️'],
    };
  }
  if (pathname.startsWith('/orders')) {
    return {
      mode: 'delivery',
      wavePrimary: '16, 185, 129',
      waveSecondary: '255, 107, 53',
      orbPrimary: 'rgba(255, 107, 53, 0.12)',
      orbSecondary: 'rgba(16, 185, 129, 0.11)',
      foods: ['🛵', '📦', '🍕', '🥡', '🥟', '☕'],
    };
  }
  if (pathname.startsWith('/restaurants')) {
    return {
      mode: 'culinary',
      wavePrimary: '255, 159, 67',
      waveSecondary: '255, 107, 53',
      orbPrimary: 'rgba(255, 159, 67, 0.16)',
      orbSecondary: 'rgba(255, 107, 53, 0.13)',
      foods: ['🍛', '🍕', '🌮', '🍜', '🍨', '🥗'],
    };
  }
  if (pathname.startsWith('/login') || pathname.startsWith('/signup')) {
    return {
      mode: 'auth',
      wavePrimary: '255, 107, 53',
      waveSecondary: '255, 184, 107',
      orbPrimary: 'rgba(255, 107, 53, 0.15)',
      orbSecondary: 'rgba(255, 210, 157, 0.22)',
      foods: ['🍽️', '🥐', '🍊', '🍜'],
    };
  }
  return {
    mode: 'brand',
    wavePrimary: '255, 107, 53',
    waveSecondary: '255, 159, 67',
    orbPrimary: 'rgba(255, 107, 53, 0.14)',
    orbSecondary: 'rgba(255, 184, 107, 0.18)',
    foods: ['🍛', '🍕', '🍜', '🥗', '🥟', '🍨'],
  };
}

const FLOATING_SLOTS = [
  { left: '6%', top: '16%', size: 'text-3xl', delay: 0, dur: 6.5 },
  { left: '88%', top: '14%', size: 'text-3xl', delay: 1.1, dur: 7.2 },
  { left: '12%', top: '68%', size: 'text-2xl', delay: 2.0, dur: 6.8 },
  { left: '86%', top: '64%', size: 'text-3xl', delay: 0.6, dur: 7.5 },
  { left: '48%', top: '86%', size: 'text-2xl', delay: 1.6, dur: 6.2 },
  { left: '72%', top: '38%', size: 'text-2xl', delay: 2.4, dur: 7.0 },
];

export function AmbientBackground() {
  const { pathname } = useLocation();
  const themeMode = useThemeStore((s) => s.theme);
  const theme = getPageTheme(pathname);
  const canvasRef = useRef(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const isDarkRef = useRef(themeMode === 'dark');
  isDarkRef.current = themeMode === 'dark';

  const { scrollY } = useScroll();
  const parallaxSlow = useTransform(scrollY, [0, 1200], [0, -70]);
  const parallaxFast = useTransform(scrollY, [0, 1200], [0, -130]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = 0;
    let time = 0;
    const pointer = { x: 0.5, y: 0.5, active: false };

    // Glossy 3D floating spheres (food/spice inspired palette)
    const spheres = Array.from({ length: 18 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      r: 8 + (i % 5) * 6,
      vx: (Math.random() - 0.5) * 0.00035,
      vy: -0.00018 - Math.random() * 0.0003,
      phase: Math.random() * Math.PI * 2,
      palette:
        i % 3 === 0
          ? ['#FF9F43', '#FF6B35']
          : i % 3 === 1
          ? ['#FDE68A', '#F59E0B']
          : ['#A7F3D0', '#10B981'],
    }));

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const onPointerMove = (e) => {
      if (!width || !height) return;
      pointer.x = e.clientX / width;
      pointer.y = e.clientY / height;
      pointer.active = true;
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onPointerMove, { passive: true });

    const drawCreamWave = (yRatio, amplitude, freq, speed, rgb, opacity) => {
      ctx.beginPath();
      const baseY = height * yRatio;
      ctx.moveTo(0, height);
      for (let x = 0; x <= width; x += 28) {
        const normX = x / Math.max(width, 1);
        const w1 = Math.sin(normX * freq + time * speed) * amplitude;
        const w2 = Math.cos(normX * (freq * 0.6) - time * (speed * 0.7)) * (amplitude * 0.45);
        const pointerOffset = pointer.active
          ? (pointer.y - 0.5) * 24 * Math.sin(normX * Math.PI)
          : 0;
        ctx.lineTo(x, baseY + w1 + w2 + pointerOffset);
      }
      ctx.lineTo(width, height);
      ctx.closePath();

      const grad = ctx.createLinearGradient(0, baseY - amplitude, 0, height);
      grad.addColorStop(0, `rgba(${rgb}, ${opacity})`);
      grad.addColorStop(0.6, `rgba(${rgb}, ${opacity * 0.3})`);
      grad.addColorStop(
        1,
        isDarkRef.current ? 'rgba(13, 17, 23, 0)' : 'rgba(255, 251, 245, 0)'
      );
      ctx.fillStyle = grad;
      ctx.fill();
    };

    const renderFrame = () => {
      const current = themeRef.current;
      ctx.clearRect(0, 0, width, height);

      drawCreamWave(0.72, 38, 4.0, 0.75, current.wavePrimary, 0.11);
      drawCreamWave(0.80, 30, 3.0, -0.6, current.waveSecondary, 0.09);

      for (const s of spheres) {
        if (!prefersReducedMotion) {
          s.x += s.vx;
          s.y += s.vy;
          if (s.y < -0.06) s.y = 1.06;
          if (s.x < -0.06) s.x = 1.06;
          if (s.x > 1.06) s.x = -0.06;
        }

        const parallaxX = pointer.active ? (pointer.x - 0.5) * s.r * 1.1 : 0;
        const cx = s.x * width + parallaxX;
        const cy = s.y * height + Math.sin(time * 1.4 + s.phase) * 8;

        // 3D shaded glossy sphere
        const grad = ctx.createRadialGradient(
          cx - s.r * 0.32,
          cy - s.r * 0.32,
          s.r * 0.1,
          cx,
          cy,
          s.r
        );
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
        grad.addColorStop(0.35, s.palette[0]);
        grad.addColorStop(1, s.palette[1]);

        ctx.save();
        ctx.globalAlpha = 0.22;
        ctx.beginPath();
        ctx.arc(cx, cy, s.r, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
        ctx.restore();
      }

      if (!prefersReducedMotion) {
        time += 0.016;
        rafId = window.requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onPointerMove);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-colors duration-300 ${
        themeMode === 'dark' ? 'bg-[#0D1117]' : 'bg-[#FFFBF5]'
      }`}
    >
      {/* Subtle warm dot pattern */}
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'radial-gradient(rgba(214, 186, 152, 0.45) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Parallax warm glowing orbs */}
      <motion.div
        style={{ y: parallaxSlow }}
        animate={{
          x: [0, 40, -20, 0],
          backgroundColor: theme.orbPrimary,
        }}
        transition={{
          x: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
          backgroundColor: { duration: 0.7 },
        }}
        className="absolute -top-32 -left-24 h-[28rem] w-[28rem] rounded-full blur-[110px]"
      />

      <motion.div
        style={{ y: parallaxFast }}
        animate={{
          x: [0, -45, 25, 0],
          backgroundColor: theme.orbSecondary,
        }}
        transition={{
          x: { duration: 22, repeat: Infinity, ease: 'easeInOut' },
          backgroundColor: { duration: 0.7 },
        }}
        className="absolute top-1/3 -right-28 h-[28rem] w-[28rem] rounded-full blur-[120px]"
      />

      {/* 3D Floating Food Badges with gentle parallax */}
      <motion.div style={{ y: parallaxFast }} className="absolute inset-0">
        {theme.foods.map((emoji, idx) => {
          const slot = FLOATING_SLOTS[idx % FLOATING_SLOTS.length];
          return (
            <motion.div
              key={`${theme.mode}-${idx}`}
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{
                opacity: 0.55,
                scale: 1,
                y: [0, -14, 0],
                rotate: [0, idx % 2 === 0 ? 7 : -7, 0],
              }}
              transition={{
                opacity: { duration: 0.5 },
                scale: { duration: 0.5 },
                y: {
                  duration: slot.dur,
                  delay: slot.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
                rotate: {
                  duration: slot.dur + 1,
                  delay: slot.delay,
                  repeat: Infinity,
                  ease: 'easeInOut',
                },
              }}
              style={{ left: slot.left, top: slot.top }}
              className={`hidden sm:flex absolute items-center justify-center rounded-2xl bg-white/80 px-3 py-2 shadow-lg shadow-orange-900/5 border border-[#F2E4D3] backdrop-blur-sm ${slot.size}`}
            >
              {emoji}
            </motion.div>
          );
        })}
      </motion.div>

      {/* Continuous 60fps canvas food spheres & silk waves */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
