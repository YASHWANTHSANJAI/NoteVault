// Nanotech suit presets. Every colour in the UI derives from these values.
const suit = (name, tag, bg, bg2, surface, primary, secondary, tertiary, text, muted, onPrimary, light) =>
  ({ name, tag, bg, bg2, surface, primary, secondary, tertiary, text, muted, onPrimary, light });

export const SUITS = {
  'mark-85': suit('Mark 85', 'Nano red & gold', '#0a0506', '#1c0a0d', '#170c0f', '#ff4d5e', '#ffc14d', '#ffd98a', '#fff1ec', '#bb9a93', '#1a0306'),
  'nano-arc': suit('Nano Arc', 'Reactor blue', '#030913', '#06192d', '#0a1626', '#3fd8ff', '#8b7bff', '#ffc861', '#e8f4ff', '#8aa2bf', '#021320'),
  'bleeding-edge': suit('Bleeding Edge', 'Black & gold', '#050505', '#17130a', '#121110', '#ffcf5c', '#ff6a3d', '#ffe9a8', '#f7f2e6', '#a59c88', '#1a1203'),
  rescue: suit('Rescue', 'Violet & silver', '#07060f', '#15102b', '#110f20', '#9b87ff', '#cfd8e8', '#ffb8e1', '#f1efff', '#9c97ba', '#0c0820'),
  vibranium: suit('Vibranium', 'Deep purple', '#05030a', '#140a26', '#0f0a1a', '#b973ff', '#3fe0c0', '#e3c3ff', '#f3ecff', '#a194ba', '#12041f'),
  extremis: suit('Extremis', 'Molten orange', '#0b0603', '#220f05', '#181009', '#ff8a3d', '#ff3d6e', '#ffd0a1', '#fff3e8', '#bda18c', '#1c0b02'),
  viridian: suit('Viridian', 'Emerald nanites', '#030a07', '#072016', '#0a1811', '#3ee8a0', '#3fd8ff', '#d6ff8a', '#eafff4', '#89b09d', '#02170e'),
  stealth: suit('Stealth', 'Monochrome', '#060708', '#121418', '#101215', '#e9eef5', '#7f8ea3', '#c9d2de', '#f1f4f8', '#8b95a3', '#0b0d10'),
  'liquid-silver': suit('Liquid Silver', 'Light mode', '#edf1f7', '#d9e2f0', '#ffffff', '#0a66ff', '#e8344e', '#9a6410', '#0d1726', '#56667e', '#ffffff', true),
  'study-paper': suit('Study Paper', 'Warm light', '#f6f1e7', '#ece2cf', '#fffdf8', '#b3261e', '#8a5a00', '#6b4bb8', '#231b14', '#6e6256', '#ffffff', true),
};

export const FONTS = {
  rajdhani: { name: 'Rajdhani', css: "'Rajdhani', system-ui, sans-serif", note: 'Tech' },
  orbitron: { name: 'Orbitron', css: "'Orbitron', system-ui, sans-serif", note: 'Futuristic' },
  exo: { name: 'Exo 2', css: "'Exo 2', system-ui, sans-serif", note: 'Sleek' },
  grotesk: { name: 'Space Grotesk', css: "'Space Grotesk', system-ui, sans-serif", note: 'Modern' },
};

export const SHAPES = { fluid: { name: 'Fluid', r: 22 }, balanced: { name: 'Balanced', r: 14 }, sharp: { name: 'Sharp', r: 5 } };
export const MOTIONS = { full: { name: 'Full', speed: 1 }, calm: { name: 'Calm', speed: 1.7 }, off: { name: 'Off', speed: 0.001 } };
export const BACKGROUNDS = { particles: 'Nanites', hex: 'Hex armour', circuit: 'Circuit', aurora: 'Aurora', grid: 'Blueprint', none: 'Plain' };
export const DENSITIES = { comfy: { name: 'Comfortable', k: 1 }, compact: { name: 'Compact', k: 0.78 } };
export const CARDS = { glass: 'Glass', liquid: 'Liquid', outline: 'Outline', solid: 'Solid' };
export const LAYOUTS = { grid: 'Grid', list: 'List' };
export const TRANSITIONS = { assemble: 'Assemble', glide: 'Glide', zoom: 'Zoom', flip: 'Flip' };
export const TEXT_SIZES = { s: { name: 'Small', px: 14 }, m: { name: 'Medium', px: 15 }, l: { name: 'Large', px: 17 } };
export const READ_FILTERS = { original: 'Original', clarity: 'Clarity', ink: 'Ink', night: 'Night' };
export const AI_LANGS = ['English', 'Tamil', 'Hindi', 'Telugu', 'Malayalam', 'Kannada', 'Tanglish'];
export const AI_STYLES = { simple: 'Simple', detailed: 'Detailed', exam: 'Exam ready' };

export const DEFAULT_SETTINGS = {
  suit: 'mark-85',
  accent: null, // custom colours override the suit's
  accent2: null,
  shape: 'fluid',
  motion: 'full',
  background: 'particles',
  particles: 60, // % density of the animated background
  density: 'comfy',
  font: 'rajdhani',
  textSize: 'm',
  card: 'glass',
  layout: 'grid',
  transition: 'assemble',
  glass: 72, // panel opacity %
  glow: 55, // neon glow strength %
  cursorGlow: true,
  readFilter: 'original',
  aiLang: 'English',
  aiStyle: 'simple',
};

const OPTIONS = { suit: SUITS, font: FONTS, shape: SHAPES, motion: MOTIONS, background: BACKGROUNDS, density: DENSITIES, textSize: TEXT_SIZES, card: CARDS, layout: LAYOUTS, transition: TRANSITIONS, readFilter: READ_FILTERS, aiStyle: AI_STYLES };

// Merge anything (saved or imported settings) with the defaults, dropping invalid values.
export function sanitize(input) {
  const s = { ...DEFAULT_SETTINGS };
  if (!input || typeof input !== 'object') return s;
  for (const k of Object.keys(DEFAULT_SETTINGS)) {
    const v = input[k];
    if (v === undefined) continue;
    if (OPTIONS[k]) { if (typeof v === 'string' && Object.hasOwn(OPTIONS[k], v)) s[k] = v; }
    else if (k === 'accent' || k === 'accent2') { if (v === null || /^#[0-9a-f]{6}$/i.test(v)) s[k] = v; }
    else if (k === 'aiLang') { if (AI_LANGS.includes(v)) s[k] = v; }
    else if (typeof DEFAULT_SETTINGS[k] === 'number') { if (Number.isFinite(v)) s[k] = Math.min(100, Math.max(0, v)); }
    else if (typeof v === typeof DEFAULT_SETTINGS[k]) s[k] = v;
  }
  return s;
}

export function randomLook() {
  const pick = (o) => { const k = Object.keys(o); return k[Math.floor(Math.random() * k.length)]; };
  const dark = Object.fromEntries(Object.entries(SUITS).filter(([, v]) => !v.light));
  return {
    suit: pick(dark), accent: null, accent2: null, shape: pick(SHAPES), font: pick(FONTS), card: pick(CARDS),
    transition: pick(TRANSITIONS), background: pick({ particles: 1, hex: 1, circuit: 1, aurora: 1, grid: 1 }),
    glow: 30 + Math.floor(Math.random() * 60), glass: 55 + Math.floor(Math.random() * 35),
  };
}

// Pick black/white text for a custom accent colour.
export const readableOn = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? '#0b0d10' : '#ffffff';
};
