import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ZoomIn, ZoomOut, RotateCw, Maximize2, Minimize2 } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { filtered, canvasOf } from '../lib/images.js';
import { READ_FILTERS } from '../lib/themes.js';
import { Seg } from './SettingsDrawer.jsx';
import Loader from './Loader.jsx';
import { Legibility } from './NoteCard.jsx';

function turned(src, quarter) {
  if (!quarter) return src;
  const side = quarter % 2;
  const c = canvasOf(side ? src.height : src.width, side ? src.width : src.height);
  const x = c.getContext('2d');
  x.translate(c.width / 2, c.height / 2); x.rotate((quarter * Math.PI) / 2); x.drawImage(src, -src.width / 2, -src.height / 2);
  return c;
}

export default function Viewer({ pages, info, page, setPage }) {
  const { settings } = useTheme();
  const [mode, setMode] = useState(settings.readFilter);
  const [zoom, setZoom] = useState(1);
  const [rot, setRot] = useState(0);
  const [full, setFull] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState('');
  const holder = useRef(null);
  const raw = useRef(new Map());
  useEffect(() => setMode(settings.readFilter), [settings.readFilter]);
  useEffect(() => { raw.current.clear(); }, [pages]);

  useEffect(() => {
    let live = true;
    setLoading(true); setErr('');
    (async () => {
      try {
        let c = raw.current.get(page);
        if (!c) { c = await pages[page].canvas(); raw.current.set(page, c); if (raw.current.size > 4) raw.current.delete(raw.current.keys().next().value); }
        await new Promise((r) => setTimeout(r, 30));
        if (!live) return;
        const out = turned(filtered(c, mode), rot);
        const view = canvasOf(out.width, out.height);
        view.getContext('2d').drawImage(out, 0, 0);
        view.setAttribute('role', 'img'); view.setAttribute('aria-label', `Page ${page + 1}`);
        holder.current?.replaceChildren(view);
        setLoading(false);
      } catch (e) { if (live) { setErr(e.message); setLoading(false); } }
    })();
    return () => { live = false; };
  }, [pages, page, mode, rot]);

  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.('input, textarea, select')) return;
      if (e.key === 'ArrowRight') setPage((p) => Math.min(pages.length - 1, p + 1));
      if (e.key === 'ArrowLeft') setPage((p) => Math.max(0, p - 1));
      if (e.key === 'Escape') setFull(false);
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, [pages.length]);

  const meta = info?.find((p) => p.n === page + 1);

  return (
    <div className={'viewer panel' + (full ? ' full' : '')}>
      <div className="viewer-bar">
        <div className="foot-actions">
          <button className="icon-btn sm" disabled={!page} onClick={() => setPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></button>
          <span className="mono">{page + 1} / {pages.length}</span>
          <button className="icon-btn sm" disabled={page >= pages.length - 1} onClick={() => setPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></button>
          {meta && <Legibility score={meta.legibility} />}
        </div>
        <div className="foot-actions">
          <button className="icon-btn sm" onClick={() => setZoom((z) => Math.max(0.5, z - 0.25))} aria-label="Zoom out"><ZoomOut size={15} /></button>
          <button className="icon-btn sm" onClick={() => setZoom((z) => Math.min(3, z + 0.25))} aria-label="Zoom in"><ZoomIn size={15} /></button>
          <button className="icon-btn sm" onClick={() => setRot((r) => (r + 1) % 4)} aria-label="Rotate"><RotateCw size={15} /></button>
          <button className="icon-btn sm" onClick={() => setFull(!full)} aria-label="Full screen">{full ? <Minimize2 size={15} /> : <Maximize2 size={15} />}</button>
        </div>
      </div>
      <Seg label="Page filter" value={mode} options={READ_FILTERS} onChange={setMode} />
      {meta?.issues && mode === 'original' && <p className="notice">This page has {meta.issues}. Try <button className="link-btn" onClick={() => setMode('clarity')}>Clarity</button> or <button className="link-btn" onClick={() => setMode('ink')}>Ink</button>.</p>}
      <div className="sheet">
        {loading && <Loader label="Rendering page" />}
        {err && <p className="error">{err}</p>}
        <div ref={holder} className="sheet-inner" style={{ width: `${zoom * 100}%`, display: loading ? 'none' : 'block' }} />
      </div>
    </div>
  );
}
