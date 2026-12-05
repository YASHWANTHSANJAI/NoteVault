import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useState } from 'react';
import { DEFAULT_SETTINGS, DENSITIES, FONTS, MOTIONS, SHAPES, SUITS, TEXT_SIZES, readableOn, sanitize } from '../lib/themes.js';

const KEY = 'notevault-theme-v1';
const PRESETS_KEY = 'notevault-presets-v1';
const read = (k, fallback) => { try { return JSON.parse(localStorage.getItem(k)) || fallback; } catch { return fallback; } };
const ThemeCtx = createContext(null);

const load = () => {
  const saved = read(KEY, {});
  const s = sanitize(saved);
  if (!saved.motion && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) s.motion = 'calm';
  return s;
};

export function applyTheme(s) {
  const root = document.documentElement;
  const suit = SUITS[s.suit];
  const vars = {
    '--bg': suit.bg, '--bg2': suit.bg2, '--surface': suit.surface,
    '--primary': s.accent || suit.primary,
    '--on-primary': s.accent ? readableOn(s.accent) : suit.onPrimary,
    '--secondary': s.accent2 || suit.secondary, '--tertiary': suit.tertiary,
    '--text': suit.text, '--muted': suit.muted,
    '--display': FONTS[s.font].css,
    '--r': `${SHAPES[s.shape].r}px`,
    '--speed': MOTIONS[s.motion].speed,
    '--density': DENSITIES[s.density].k,
    '--glass': `${s.glass}%`,
    '--glow-k': `${s.glow}%`,
    '--font-size': `${TEXT_SIZES[s.textSize].px}px`,
  };
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  root.dataset.mode = suit.light ? 'light' : 'dark';
  root.dataset.motion = s.motion;
  root.dataset.shape = s.shape;
  root.dataset.bg = s.background;
  root.dataset.card = s.card;
  root.dataset.layout = s.layout;
  root.dataset.transition = s.transition;
  root.style.colorScheme = suit.light ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', suit.bg);
}

export function ThemeProvider({ children }) {
  const [settings, setSettings] = useState(load);

  useLayoutEffect(() => { applyTheme(settings); }, [settings]);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
  }, [settings]);

  // Change settings; colour changes "flood" the screen from the click point.
  const update = useCallback((patch, evt) => {
    const next = { ...settings, ...patch };
    const colourChange = 'suit' in patch;
    if (colourChange && document.startViewTransition && settings.motion !== 'off') {
      const x = evt?.clientX ?? window.innerWidth / 2;
      const y = evt?.clientY ?? 0;
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      const vt = document.startViewTransition(() => { applyTheme(next); setSettings(next); });
      vt.ready.then(() => {
        document.documentElement.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
          { duration: 750 * MOTIONS[settings.motion].speed, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
        );
      }).catch(() => {});
    } else {
      setSettings(next);
    }
  }, [settings]);

  const reset = (evt) => update(DEFAULT_SETTINGS, evt);

  // Named looks the user saves for later.
  const [presets, setPresets] = useState(() => read(PRESETS_KEY, []));
  useEffect(() => {
    try { localStorage.setItem(PRESETS_KEY, JSON.stringify(presets)); } catch { /* ignore */ }
  }, [presets]);
  const savePreset = (name) => setPresets((l) => [...l.filter((p) => p.name !== name), { name, settings }].slice(-8));
  const removePreset = (name) => setPresets((l) => l.filter((p) => p.name !== name));

  // Global micro-interactions: ripples on buttons and a spotlight that follows the pointer on panels.
  useEffect(() => {
    const ripple = (e) => {
      const el = e.target.closest('.btn, .tab, .nav-link, .vote-btn, .role-opt, .chip.pick, .seg button');
      if (!el || document.documentElement.dataset.motion === 'off') return;
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height) * 2.2;
      const span = document.createElement('span');
      span.className = 'ripple';
      span.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - rect.left - size / 2}px;top:${e.clientY - rect.top - size / 2}px`;
      el.appendChild(span);
      span.addEventListener('animationend', () => span.remove());
    };
    const spot = (e) => {
      const el = e.target.closest?.('.panel, .note-card, .btn-primary');
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      el.style.setProperty('--my', `${e.clientY - rect.top}px`);
    };
    document.addEventListener('pointerdown', ripple);
    document.addEventListener('pointermove', spot, { passive: true });
    return () => { document.removeEventListener('pointerdown', ripple); document.removeEventListener('pointermove', spot); };
  }, []);

  return <ThemeCtx.Provider value={{ settings, update, reset, presets, savePreset, removePreset }}>{children}</ThemeCtx.Provider>;
}

export const useTheme = () => useContext(ThemeCtx);
