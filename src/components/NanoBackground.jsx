import { useEffect, useRef } from 'react';
import { useTheme } from '../context/ThemeContext.jsx';

// Flowing nanoparticle field that drifts toward the pointer and links up like assembling nanites.
function Particles({ settings }) {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const c1 = css.getPropertyValue('--primary').trim() || '#ff4d5e';
    const c2 = css.getPropertyValue('--secondary').trim() || '#ffc14d';
    const calm = settings.motion === 'calm';
    const still = settings.motion === 'off';
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w, h, parts, raf;
    const mouse = { x: -9999, y: -9999 };

    const resize = () => {
      w = canvas.width = innerWidth * dpr; h = canvas.height = innerHeight * dpr;
      canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
      const n = Math.round(Math.min(150, (innerWidth * innerHeight) / 10000) * (settings.particles / 100));
      parts = Array.from({ length: n }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35 * dpr, vy: (Math.random() - 0.5) * 0.35 * dpr,
        r: (Math.random() * 1.6 + 0.6) * dpr, c: Math.random() < 0.7 ? c1 : c2,
      }));
    };
    const link = 120 * dpr;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        if (!still) {
          const dx = mouse.x - p.x, dy = mouse.y - p.y, d = Math.hypot(dx, dy);
          if (d < 180 * dpr && d > 1) { p.vx += (dx / d) * 0.012 * dpr; p.vy += (dy / d) * 0.012 * dpr; }
          p.vx *= 0.985; p.vy *= 0.985;
          const sp = calm ? 0.4 : 1;
          p.x += p.vx * sp + (Math.random() - 0.5) * 0.08; p.y += p.vy * sp + (Math.random() - 0.5) * 0.08;
          if (p.x < 0) p.x = w; if (p.x > w) p.x = 0; if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
        }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.c; ctx.globalAlpha = 0.7; ctx.fill();
      }
      ctx.lineWidth = 0.6 * dpr;
      for (let i = 0; i < parts.length; i++) {
        for (let j = i + 1; j < parts.length; j++) {
          const a = parts[i], b = parts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d < link) {
            ctx.globalAlpha = (1 - d / link) * 0.28; ctx.strokeStyle = a.c;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      }
      ctx.globalAlpha = 1;
      if (!still && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const move = (e) => { mouse.x = e.clientX * dpr; mouse.y = e.clientY * dpr; };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) draw(); };
    resize(); draw();
    addEventListener('resize', resize); addEventListener('pointermove', move, { passive: true });
    document.addEventListener('visibilitychange', vis);
    return () => {
      cancelAnimationFrame(raf); removeEventListener('resize', resize); removeEventListener('pointermove', move);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [settings.suit, settings.accent, settings.accent2, settings.motion, settings.particles]);

  return <canvas ref={ref} className="bg-canvas" aria-hidden="true" />;
}

// Shared canvas loop for the hex-armour and circuit backgrounds.
function Painted({ settings, kind }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(document.documentElement);
    const c1 = css.getPropertyValue('--primary').trim();
    const c2 = css.getPropertyValue('--secondary').trim();
    const still = settings.motion === 'off';
    const slow = settings.motion === 'calm' ? 0.45 : 1;
    const density = 0.35 + settings.particles / 100;
    let raf, w, h, runners = [], t = 0;
    const R = 30;
    const spawn = () => ({ x: Math.round((Math.random() * w) / 32) * 32, y: Math.round((Math.random() * h) / 32) * 32, d: Math.floor(Math.random() * 4), life: 60 + Math.random() * 160, c: Math.random() < 0.65 ? c1 : c2 });
    const resize = () => {
      w = canvas.width = innerWidth; h = canvas.height = innerHeight;
      runners = Array.from({ length: Math.round(22 * density) }, spawn);
      ctx.clearRect(0, 0, w, h);
    };
    const hex = (x, y, r) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i + Math.PI / 6; ctx.lineTo(x + r * Math.cos(a), y + r * Math.sin(a)); }
      ctx.closePath();
    };
    const drawHex = () => {
      ctx.clearRect(0, 0, w, h);
      const dx = Math.sqrt(3) * R, dy = 1.5 * R;
      for (let row = 0, y = 0; y < h + R; row++, y += dy) {
        for (let x = row % 2 ? dx / 2 : 0; x < w + R; x += dx) {
          const wave = Math.sin(x * 0.006 + y * 0.008 - t * 0.025) ** 12;
          ctx.strokeStyle = c1; ctx.globalAlpha = 0.05 + wave * 0.35 * density; ctx.lineWidth = 1; hex(x, y, R - 3); ctx.stroke();
          if (wave > 0.75) { ctx.fillStyle = c2; ctx.globalAlpha = (wave - 0.75) * 0.35; ctx.fill(); }
        }
      }
    };
    const drawCircuit = () => {
      ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1; ctx.fillStyle = 'rgba(0,0,0,0.045)'; ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'source-over';
      runners.forEach((p, i) => {
        const ox = p.x, oy = p.y, v = 2;
        p.x += [v, 0, -v, 0][p.d]; p.y += [0, v, 0, -v][p.d]; p.life -= 1;
        ctx.strokeStyle = p.c; ctx.globalAlpha = 0.55; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(p.x, p.y); ctx.stroke();
        if (p.x % 32 === 0 && p.y % 32 === 0 && Math.random() < 0.3) {
          p.d = (p.d + (Math.random() < 0.5 ? 1 : 3)) % 4;
          ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill();
        }
        if (p.life < 0 || p.x < 0 || p.y < 0 || p.x > w || p.y > h) runners[i] = spawn();
      });
    };
    const frame = () => {
      t += slow;
      (kind === 'hex' ? drawHex : drawCircuit)();
      if (!still && !document.hidden) raf = requestAnimationFrame(frame);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) frame(); };
    resize();
    if (still && kind === 'circuit') for (let i = 0; i < 90; i++) drawCircuit();
    frame();
    const onResize = () => { resize(); if (still) frame(); };
    addEventListener('resize', onResize); document.addEventListener('visibilitychange', vis);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', vis); };
  }, [kind, settings.suit, settings.accent, settings.accent2, settings.motion, settings.particles]);
  return <canvas ref={ref} className="bg-canvas" aria-hidden="true" />;
}

// Soft light that trails the pointer with easing.
function CursorGlow() {
  const ref = useRef(null);
  useEffect(() => {
    let x = innerWidth / 2, y = innerHeight / 2, tx = x, ty = y, raf;
    const move = (e) => { tx = e.clientX; ty = e.clientY; };
    const loop = () => {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      if (ref.current) ref.current.style.transform = `translate3d(${x - 300}px, ${y - 300}px, 0)`;
      raf = requestAnimationFrame(loop);
    };
    addEventListener('pointermove', move, { passive: true }); loop();
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', move); };
  }, []);
  return <div ref={ref} className="cursor-glow" aria-hidden="true" />;
}

export default function NanoBackground() {
  const { settings } = useTheme();
  return (
    <div className="bg-layer" aria-hidden="true">
      {settings.background === 'particles' && <Particles settings={settings} />}
      {(settings.background === 'hex' || settings.background === 'circuit') && <Painted key={settings.background} kind={settings.background} settings={settings} />}
      {settings.background === 'aurora' && (
        <div className="aurora"><span /><span /><span /></div>
      )}
      {settings.background === 'grid' && <div className="grid-bg" />}
      {settings.cursorGlow && settings.motion !== 'off' && matchMedia('(pointer: fine)').matches && <CursorGlow />}
    </div>
  );
}
