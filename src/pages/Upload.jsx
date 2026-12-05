import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UploadCloud, X, ScanText, Sparkles, ArrowUp, ArrowDown, FileText, ArrowLeft, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { analyse, summarise, pageText } from '../lib/process.js';
import { isPdf } from '../lib/pages.js';
import { loadImage, toBlob } from '../lib/images.js';
import { OCR_LANGS } from '../lib/ocr.js';
import { DEPARTMENTS, SEMESTERS, TYPES, LIMITS, fmtSize } from '../lib/constants.js';
import { Legibility } from '../components/NoteCard.jsx';

function Toggle({ title, hint, checked, onChange, disabled }) {
  return (
    <label className="toggle-row">
      <div><b>{title}</b><span>{hint}</span></div>
      <input type="checkbox" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span className="switch" aria-hidden="true" />
    </label>
  );
}

export default function Upload({ openSettings }) {
  const { user, profile } = useAuth();
  const { notes, ai } = useLibrary();
  const toast = useToast();
  const navigate = useNavigate();
  const [step, setStep] = useState('pick'); // pick | scan | review | save
  const [files, setFiles] = useState([]);
  const [opts, setOpts] = useState({ useOcr: true, useAi: true, lang: 'eng' });
  const [f, setF] = useState({ title: '', type: 'notes', college: profile.college, dept: profile.dept, semester: profile.semester, subject: '', examYear: '', description: '', tags: '' });
  const [progress, setProgress] = useState({ label: '', value: 0 });
  const [result, setResult] = useState(null);
  const [err, setErr] = useState('');
  const [drag, setDrag] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const set = (k) => (e) => { const value = e.target.value; setF((v) => ({ ...v, [k]: value })); };

  const total = files.reduce((a, x) => a + x.blob.size, 0);
  const tooBig = total > api.maxUploadMB * 1048576;

  const add = async (list) => {
    setErr('');
    const next = [];
    for (const file of list) {
      try {
        if (isPdf(file)) next.push({ name: file.name, type: 'application/pdf', blob: file });
        else if (file.type.startsWith('image/')) {
          // Photos are shrunk before upload: faster, and well within free storage.
          const blob = await toBlob(await loadImage(file, 1800), 'image/jpeg', 0.82);
          next.push({ name: file.name.replace(/\.\w+$/, '') + '.jpg', type: 'image/jpeg', blob });
        } else setErr(`${file.name}: only PDF and image files can be uploaded.`);
      } catch (e) { setErr(`${file.name}: ${e.message}`); }
    }
    setFiles((cur) => [...cur, ...next].slice(0, LIMITS.pages));
  };
  const move = (i, by) => setFiles((l) => { const n = [...l]; [n[i], n[i + by]] = [n[i + by], n[i]]; return n; });

  const scan = async () => {
    setErr(''); setStep('scan');
    try {
      const out = await analyse(files, { ...opts, useAi: opts.useAi && ai, hint: [f.subject, f.title].filter(Boolean).join(', ') },
        (label, value) => alive.current && setProgress({ label, value }));
      if (!alive.current) return;
      setResult(out);
      const fromName = files[0].name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ').trim();
      setF((v) => ({
        ...v,
        title: v.title || out.ai?.title || (fromName.length >= 4 ? fromName : ''),
        subject: v.subject || out.ai?.subject || '',
      }));
      setStep('review');
    } catch (e) { if (alive.current) { setErr(e.message || 'Those files could not be read.'); setStep('pick'); } }
  };

  const publish = async (e) => {
    e.preventDefault();
    const title = f.title.trim(), subject = f.subject.trim();
    if (title.length < 4 || subject.length < 2) return setErr('Add a title (4+ characters) and a subject.');
    setErr(''); setStep('save'); setProgress({ label: 'Uploading', value: 0 });
    const s = summarise(result.pages);
    const tags = f.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 6);
    const firstText = result.pages.map(pageText).join(' ').replace(/\s+/g, ' ').trim().slice(0, 180);
    const meta = {
      title: title.slice(0, 120), subject: subject.slice(0, 80), type: f.type, college: f.college.trim() || profile.college,
      dept: f.dept, semester: f.semester, examYear: f.type === 'paper' ? f.examYear.trim() : '', description: f.description.trim(), tags,
      summary: (result.ai?.summary || f.description.trim() || firstText).slice(0, 900), topics: result.ai?.topics?.length ? result.ai.topics : tags,
      aiRead: Boolean(result.ai), legibility: s.legibility, searchText: s.searchText, pageCount: result.pageCount,
      authorId: user.uid, authorName: profile.name,
    };
    // Keep the stored text comfortably under Firestore's 1 MB document limit (Indian scripts use 3 bytes a letter).
    const cap = Math.floor(150000 / Math.max(1, result.pages.length));
    const content = { pages: result.pages.map((p) => ({ ...p, text: p.text.slice(0, cap), aiText: p.aiText.slice(0, cap) })), questions: result.ai?.questions || [] };
    try {
      const id = await api.createNote(meta, content, files, (v) => alive.current && setProgress({ label: 'Uploading', value: v }));
      toast('Added to the vault');
      if (alive.current) navigate(`/note/${id}`);
    } catch (e2) { setErr(e2.message); setStep('review'); }
  };

  if (step === 'scan' || step === 'save') {
    return (
      <div className="page narrow">
        <div className="panel scanner">
          <div className="scan-sheet" aria-hidden="true"><i /><i /><i /><i /><i /><i /><span /></div>
          <h2>{step === 'scan' ? 'Nanites are reading your pages' : 'Sealing it into the vault'}</h2>
          <p className="mono muted" role="status">{progress.label}…</p>
          <div className="bar"><span style={{ width: `${Math.round(progress.value * 100)}%` }} /></div>
          <p className="mono">{Math.round(progress.value * 100)}%</p>
        </div>
      </div>
    );
  }

  const duplicate = step === 'review' && notes?.find((n) => n.title.toLowerCase() === f.title.trim().toLowerCase());

  return (
    <div className="page narrow">
      <div>
        <p className="eyebrow mono">{step === 'pick' ? 'STEP 1 OF 2 · ADD PAGES' : 'STEP 2 OF 2 · CHECK AND PUBLISH'}</p>
        <h1>{step === 'pick' ? 'Upload to the vault' : 'Looks good?'}</h1>
      </div>

      {step === 'pick' && (
        <div className="stack">
          <label className={'dropzone panel' + (drag ? ' drag' : '')}
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); add([...e.dataTransfer.files]); }}>
            <UploadCloud size={36} />
            <b>Drop photos or a PDF here, or tap to choose</b>
            <span className="muted small">Up to {api.maxUploadMB} MB in total. Add photos in page order.</span>
            <input type="file" accept="image/*,application/pdf" multiple onChange={(e) => { add([...e.target.files]); e.target.value = ''; }} />
          </label>
          {files.length > 0 && (
            <ul className="file-list panel">
              {files.map((x, i) => (
                <li key={i + x.name}>
                  <FileText size={16} /><span>{x.name}</span><small className="mono muted">{fmtSize(x.blob.size)}</small>
                  <button className="icon-btn sm" disabled={!i} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp size={13} /></button>
                  <button className="icon-btn sm" disabled={i === files.length - 1} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown size={13} /></button>
                  <button className="icon-btn sm danger" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label="Remove"><X size={13} /></button>
                </li>
              ))}
              <li className={'total mono' + (tooBig ? ' over' : '')}>Total {fmtSize(total)}{tooBig ? `: over the ${api.maxUploadMB} MB limit. Compress the PDF or remove pages.` : ''}</li>
            </ul>
          )}
          <div className="panel stack">
            <p className="panel-label mono"><ScanText size={13} /> READING OPTIONS</p>
            <Toggle title="OCR text" hint="Runs on your device. Best for printed pages and neat writing." checked={opts.useOcr} onChange={(v) => setOpts({ ...opts, useOcr: v })} />
            {opts.useOcr && <label className="field"><span>Language on the pages</span><select value={opts.lang} onChange={(e) => setOpts({ ...opts, lang: e.target.value })}>{Object.entries(OCR_LANGS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></label>}
            <Toggle title="AI deep read" disabled={!ai} checked={ai && opts.useAi} onChange={(v) => setOpts({ ...opts, useAi: v })}
              hint={ai ? `Reads handwriting and faint pages, writes a title and summary. First ${LIMITS.aiPages} pages are sent to Google Gemini.` : 'Needs a free Gemini key.'} />
            {!ai && <button className="link-btn small" onClick={openSettings}><Sparkles size={13} /> Add a key in Customise → AI</button>}
          </div>
          <p className="muted small">Only upload material you are allowed to share. Cover names, register numbers and phone numbers before photographing.</p>
          {err && <p className="error">{err}</p>}
          <div className="actions"><button className="btn btn-primary" disabled={!files.length || tooBig} onClick={scan}><ScanText size={16} /> Scan pages</button></div>
        </div>
      )}

      {step === 'review' && result && (
        <form className="stack" onSubmit={publish}>
          {result.warnings.map((w) => <p key={w} className="notice">{w}</p>)}
          <div className="panel stack">
            <label className="field"><span>Title</span><input value={f.title} onChange={set('title')} minLength={4} maxLength={120} required placeholder="e.g. DSP Unit 2: DFT and FFT" /></label>
            {duplicate && <p className="notice">Something with this exact title is already in the vault.</p>}
            <div className="row2">
              <label className="field"><span>Type</span><select value={f.type} onChange={set('type')}>{Object.entries(TYPES).map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
              <label className="field"><span>Subject</span><input value={f.subject} onChange={set('subject')} minLength={2} maxLength={80} required list="subjects" placeholder="Digital Signal Processing" /></label>
            </div>
            <datalist id="subjects">{[...new Set((notes || []).map((n) => n.subject))].map((s) => <option key={s} value={s} />)}</datalist>
            <label className="field"><span>College</span><input value={f.college} onChange={set('college')} maxLength={120} /></label>
            <div className="row2">
              <label className="field"><span>Department</span><select value={f.dept} onChange={set('dept')}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select></label>
              <label className="field"><span>Semester</span><select value={f.semester} onChange={set('semester')}>{SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}</select></label>
            </div>
            {f.type === 'paper' && <label className="field"><span>Exam year</span><input value={f.examYear} onChange={set('examYear')} maxLength={12} placeholder="2025" /></label>}
            <label className="field"><span>Tags <i>(comma separated)</i></span><input value={f.tags} onChange={set('tags')} placeholder="unit 2, important" maxLength={150} /></label>
            <label className="field"><span>Note for readers <i>(optional)</i></span><textarea rows={2} maxLength={300} value={f.description} onChange={set('description')} /></label>
          </div>
          {result.ai && <div className="panel"><p className="panel-label mono"><Sparkles size={13} /> AI SUMMARY</p><p>{result.ai.summary}</p><div className="chips">{result.ai.topics.map((t) => <span key={t} className="chip">{t}</span>)}</div></div>}
          <div className="panel">
            <p className="panel-label mono">PAGE CHECK</p>
            {result.pages.map((p) => (
              <details key={p.n} className="page-check">
                <summary><span>Page {p.n}</span><Legibility score={p.legibility} /><small className="muted">{p.issues}</small></summary>
                <pre>{pageText(p) || 'No text was found on this page.'}</pre>
              </details>
            ))}
          </div>
          {err && <p className="error">{err}</p>}
          <div className="actions">
            <button type="button" className="btn btn-ghost" onClick={() => setStep('pick')}><ArrowLeft size={16} /> Back</button>
            <button className="btn btn-primary"><Check size={16} /> Publish</button>
          </div>
        </form>
      )}
    </div>
  );
}
