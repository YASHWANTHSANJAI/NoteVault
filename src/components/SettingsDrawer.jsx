import { useEffect, useState } from 'react';
import { X, RotateCcw, Check, Pipette, Shuffle, Save, Copy, Download, KeyRound, Eye, EyeOff } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { AI_LANGS, AI_STYLES, BACKGROUNDS, CARDS, DENSITIES, FONTS, LAYOUTS, MOTIONS, READ_FILTERS, SHAPES, SUITS, TEXT_SIZES, TRANSITIONS, randomLook, sanitize } from '../lib/themes.js';
import { getOwnKey, setOwnKey } from '../lib/ai.js';

const ACCENTS = ['#ff4d5e', '#ff8a3d', '#ffcf5c', '#3ee8a0', '#3fd8ff', '#0a66ff', '#9b87ff', '#ff5fb8'];
const TABS = { look: 'Look', motion: 'Motion', reading: 'Reading', ai: 'AI' };

export function Seg({ value, options, onChange, label }) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {Object.entries(options).map(([k, o]) => (
        <button type="button" key={k} role="radio" aria-checked={value === k} className={value === k ? 'on' : ''} onClick={(e) => onChange(k, e)}>
          {typeof o === 'string' ? o : o.name}
        </button>
      ))}
    </div>
  );
}

function Opt({ title, hint, children }) {
  return (
    <section>
      <h3 className="opt-title">{title}</h3>
      {children}
      {hint && <p className="opt-hint">{hint}</p>}
    </section>
  );
}

function Slider({ label, value, min = 0, max = 100, left, right, onChange }) {
  return (
    <Opt title={<>{label} <span className="mono muted">{value}%</span></>}>
      <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="range" aria-label={label} />
      <div className="range-labels mono"><span>{left}</span><span>{right}</span></div>
    </Opt>
  );
}

function Accent({ label, field, fallback }) {
  const { settings: s, update } = useTheme();
  return (
    <Opt title={label}>
      <div className="accent-row">
        {ACCENTS.map((c) => (
          <button key={c} className={'accent-dot' + (s[field] === c ? ' on' : '')} style={{ background: c }}
            onClick={() => update({ [field]: c })} aria-label={`${label} ${c}`} aria-pressed={s[field] === c} />
        ))}
        <label className="accent-dot picker" title="Pick any colour">
          <Pipette size={14} />
          <input type="color" value={s[field] || fallback} onChange={(e) => update({ [field]: e.target.value })} aria-label={`Custom ${label}`} />
        </label>
        {s[field] && <button className="link-btn small" onClick={() => update({ [field]: null })}>Use suit colour</button>}
      </div>
    </Opt>
  );
}

function AiKey() {
  const toast = useToast();
  const [key, setKey] = useState(getOwnKey);
  const [show, setShow] = useState(false);
  return (
    <Opt title="Your own Gemini key" hint="Optional. Stored only in this browser and sent only to Google. Don't save it on a shared computer. Leave empty to use the key set up on the server.">
      <div className="key-row">
        <KeyRound size={16} />
        <input type={show ? 'text' : 'password'} value={key} onChange={(e) => setKey(e.target.value)} placeholder="Paste API key" autoComplete="off" aria-label="Gemini API key" />
        <button className="icon-btn" onClick={() => setShow(!show)} aria-label={show ? 'Hide key' : 'Show key'}>{show ? <EyeOff size={15} /> : <Eye size={15} />}</button>
      </div>
      <div className="actions left">
        <button className="btn btn-primary btn-sm" onClick={() => { setOwnKey(key.trim()); toast(key.trim() ? 'AI key saved' : 'AI key removed'); }}>Save key</button>
        <a className="link-btn small" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Get a free key</a>
      </div>
    </Opt>
  );
}

export default function SettingsDrawer({ open, onClose }) {
  const { settings: s, update, reset, presets, savePreset, removePreset } = useTheme();
  const toast = useToast();
  const [tab, setTab] = useState('look');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');

  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === 'Escape' && onClose();
    addEventListener('keydown', esc);
    return () => removeEventListener('keydown', esc);
  }, [open, onClose]);

  const share = async () => {
    const out = btoa(JSON.stringify(s));
    setCode(out);
    try { await navigator.clipboard.writeText(out); toast('Look code copied'); } catch { toast('Copy the code from the box', 'info'); }
  };
  const apply = () => {
    try { update(sanitize(JSON.parse(atob(code.trim())))); toast('Look applied'); }
    catch { toast('That look code is not valid', 'error'); }
  };

  return (
    <>
      <div className={'scrim' + (open ? ' show' : '')} onClick={onClose} aria-hidden="true" />
      <aside className={'drawer' + (open ? ' open' : '')} aria-label="Suit customisation" aria-hidden={!open} inert={open ? undefined : ''}>
        <header className="drawer-head">
          <div>
            <p className="eyebrow mono">SUIT CONFIGURATOR</p>
            <h2>Customise</h2>
          </div>
          <div className="foot-actions">
            <button className="icon-btn" onClick={(e) => update(randomLook(), e)} aria-label="Surprise me" title="Surprise me"><Shuffle size={16} /></button>
            <button className="icon-btn" onClick={onClose} aria-label="Close"><X size={18} /></button>
          </div>
        </header>
        <div className="drawer-tabs"><Seg label="Section" value={tab} options={TABS} onChange={setTab} /></div>

        <div className="drawer-body" key={tab}>
          {tab === 'look' && <>
            <Opt title="Suit">
              <div className="suit-grid">
                {Object.entries(SUITS).map(([k, t]) => (
                  <button key={k} className={'suit-card' + (s.suit === k ? ' on' : '')} onClick={(e) => update({ suit: k, accent: null, accent2: null }, e)}
                    style={{ '--sb': t.bg, '--sp': t.primary, '--ss': t.secondary, '--st': t.text, '--su': t.surface }} aria-pressed={s.suit === k}>
                    <span className="suit-swatch"><i /><i /><i /></span>
                    <b>{t.name}</b>
                    <small>{t.tag}</small>
                    {s.suit === k && <Check className="suit-check" size={14} />}
                  </button>
                ))}
              </div>
            </Opt>
            <Accent label="Main colour" field="accent" fallback={SUITS[s.suit].primary} />
            <Accent label="Second colour" field="accent2" fallback={SUITS[s.suit].secondary} />
            <Opt title="Card style"><Seg label="Card style" value={s.card} options={CARDS} onChange={(v) => update({ card: v })} /></Opt>
            <Opt title="Shape"><Seg label="Shape" value={s.shape} options={SHAPES} onChange={(v) => update({ shape: v })} /></Opt>
            <Slider label="Neon glow" value={s.glow} left="Subtle" right="Charged" onChange={(v) => update({ glow: v })} />
            <Slider label="Glass" value={s.glass} min={35} left="See-through" right="Solid" onChange={(v) => update({ glass: v })} />
            <Opt title="Typeface">
              <div className="font-grid">
                {Object.entries(FONTS).map(([k, f]) => (
                  <button key={k} className={'font-card' + (s.font === k ? ' on' : '')} onClick={() => update({ font: k })} aria-pressed={s.font === k}>
                    <b style={{ fontFamily: f.css }}>Aa</b><span>{f.name}</span><small>{f.note}</small>
                  </button>
                ))}
              </div>
            </Opt>
            <Opt title="My saved looks">
              <div className="key-row">
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name this look" maxLength={24} aria-label="Look name" />
                <button className="btn btn-ghost btn-sm" disabled={!name.trim()} onClick={() => { savePreset(name.trim()); setName(''); toast('Look saved'); }}><Save size={14} /> Save</button>
              </div>
              {presets.length > 0 && (
                <div className="tag-pick">
                  {presets.map((p) => (
                    <span key={p.name} className="chip pick preset">
                      <button onClick={(e) => update(sanitize(p.settings), e)}>{p.name}</button>
                      <button onClick={() => removePreset(p.name)} aria-label={`Delete ${p.name}`}><X size={11} /></button>
                    </span>
                  ))}
                </div>
              )}
              <div className="key-row">
                <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Look code" aria-label="Look code" />
                <button className="icon-btn" onClick={share} title="Copy my look code" aria-label="Copy my look code"><Copy size={15} /></button>
                <button className="icon-btn" onClick={apply} title="Apply pasted code" aria-label="Apply pasted code"><Download size={15} /></button>
              </div>
            </Opt>
          </>}

          {tab === 'motion' && <>
            <Opt title="Motion" hint="Calm slows every animation; Off removes them."><Seg label="Motion" value={s.motion} options={MOTIONS} onChange={(v) => update({ motion: v })} /></Opt>
            <Opt title="Page transition"><Seg label="Page transition" value={s.transition} options={TRANSITIONS} onChange={(v) => update({ transition: v })} /></Opt>
            <Opt title="Background"><Seg label="Background" value={s.background} options={BACKGROUNDS} onChange={(v) => update({ background: v })} /></Opt>
            <Slider label="Background intensity" value={s.particles} min={10} left="Light" right="Dense" onChange={(v) => update({ particles: v })} />
            <section>
              <label className="toggle-row">
                <div><b>Cursor glow</b><span>A soft light follows your pointer</span></div>
                <input type="checkbox" checked={s.cursorGlow} onChange={(e) => update({ cursorGlow: e.target.checked })} />
                <span className="switch" aria-hidden="true" />
              </label>
            </section>
          </>}

          {tab === 'reading' && <>
            <Opt title="Library layout"><Seg label="Layout" value={s.layout} options={LAYOUTS} onChange={(v) => update({ layout: v })} /></Opt>
            <Opt title="Text size"><Seg label="Text size" value={s.textSize} options={TEXT_SIZES} onChange={(v) => update({ textSize: v })} /></Opt>
            <Opt title="Spacing"><Seg label="Spacing" value={s.density} options={DENSITIES} onChange={(v) => update({ density: v })} /></Opt>
            <Opt title="Default page filter" hint="Clarity lifts faint pencil and shadowed photos. Night inverts for late reading.">
              <Seg label="Page filter" value={s.readFilter} options={READ_FILTERS} onChange={(v) => update({ readFilter: v })} />
            </Opt>
          </>}

          {tab === 'ai' && <>
            <Opt title="Explain in">
              <select value={s.aiLang} onChange={(e) => update({ aiLang: e.target.value })} aria-label="AI language">
                {AI_LANGS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </Opt>
            <Opt title="Explanation style"><Seg label="AI style" value={s.aiStyle} options={AI_STYLES} onChange={(v) => update({ aiStyle: v })} /></Opt>
            <AiKey />
          </>}
        </div>

        <footer className="drawer-foot">
          <button className="btn btn-ghost btn-sm" onClick={reset}><RotateCcw size={15} /> Reset to default</button>
        </footer>
      </aside>
    </>
  );
}
