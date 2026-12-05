import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowBigUp, Bookmark, Download, Flag, Trash2, Share2, Users, ScanEye } from 'lucide-react';
import { useAuth, useWatch } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { openPages } from '../lib/pages.js';
import { dataUrl, filtered } from '../lib/images.js';
import { deepRead } from '../lib/ai.js';
import { summarise } from '../lib/process.js';
import { LIMITS, SENIORCONNECT_URL, TYPES, fmtSize, timeAgo } from '../lib/constants.js';
import { quality } from '../lib/search.js';
import { Legibility, useNoteActions } from '../components/NoteCard.jsx';
import Viewer from '../components/Viewer.jsx';
import AiPanel from '../components/AiPanel.jsx';
import Loader from '../components/Loader.jsx';
import Avatar from '../components/Avatar.jsx';

function Note({ note, openSettings }) {
  const { user } = useAuth();
  const { notes, ai } = useLibrary();
  const toast = useToast();
  const navigate = useNavigate();
  const a = useNoteActions();
  const [content, setContent] = useState(null);
  const [files, setFiles] = useState(null);
  const [pages, setPages] = useState(null);
  const [err, setErr] = useState('');
  const [page, setPage] = useState(0);
  const [reading, setReading] = useState('');
  const mine = note.authorId === user.uid;

  useEffect(() => {
    let live = true;
    api.getContent(note.id).then((c) => live && setContent(c)).catch((e) => live && setErr(e.message));
    (async () => {
      const f = await api.getFiles(note);
      const p = await openPages(f, 80);
      if (live) { setFiles(f); setPages(p); }
    })().catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, [note.id]);

  const download = () => {
    files.forEach((f, i) => setTimeout(() => {
      const url = URL.createObjectURL(f.blob);
      Object.assign(document.createElement('a'), { href: url, download: f.name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, i * 250));
    if (!mine) api.countDownload(note.id).catch(() => {});
  };
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: note.title, url: location.href });
      else { await navigator.clipboard.writeText(location.href); toast('Link copied'); }
    } catch { /* closed */ }
  };
  const report = () => confirm('Report this upload as wrong, unreadable or not allowed?') && api.report(note.id, user.uid).then(() => toast('Reported. Thank you.')).catch((e) => toast(e.message, 'error'));
  const remove = () => confirm('Delete this upload for everyone?') && api.deleteNote(note).then(() => { toast('Deleted'); navigate('/'); }).catch((e) => toast(e.message, 'error'));

  // The uploader can run (or redo) the AI read later and save it for everyone.
  const aiRead = async () => {
    try {
      const batch = [];
      for (let i = 0; i < Math.min(pages.length, LIMITS.aiPages); i++) {
        setReading(`Preparing page ${i + 1}…`);
        const c = await pages[i].canvas();
        const info = content.pages.find((p) => p.n === i + 1);
        batch.push({ n: i + 1, image: dataUrl(info?.legibility < 55 ? filtered(c, 'clarity') : c), ocr: info?.text });
      }
      const out = await deepRead(batch, `${note.subject}, ${note.title}`, (d, t) => setReading(`AI reading ${d} of ${t} pages…`));
      const merged = [...content.pages];
      const cap = Math.floor(150000 / Math.max(1, merged.length));
      for (const r of out.pages) {
        const i = merged.findIndex((p) => p.n === r.n);
        const entry = { ...(merged[i] || { n: r.n, text: '' }), aiText: r.text.slice(0, cap), legibility: r.legibility, issues: r.issues };
        if (i >= 0) merged[i] = entry; else merged.push(entry);
      }
      merged.sort((x, y) => x.n - y.n);
      const next = { pages: merged, questions: out.questions };
      const s = summarise(merged);
      await api.saveContent(note.id, next, { aiRead: true, summary: out.summary || note.summary, topics: out.topics, legibility: s.legibility, searchText: s.searchText });
      setContent(next); toast(out.error ? `Partly read: ${out.error}` : 'AI reading saved');
    } catch (e) { toast(e.message, 'error'); }
    setReading('');
  };

  const related = (notes || []).filter((n) => n.id !== note.id && n.subject === note.subject).sort((x, y) => quality(y) - quality(x)).slice(0, 4);
  const size = note.files.reduce((s, f) => s + f.size, 0);

  return (
    <div className="page wide">
      <Link to="/" className="link-btn back"><ArrowLeft size={15} /> Back to the vault</Link>
      <header className="panel note-head">
        <div className="chips">
          <span className="chip mono">{TYPES[note.type]}</span><span className="chip ghost mono">{note.dept} · Sem {note.semester}</span>
          {note.examYear && <span className="chip ghost mono">{note.examYear}</span>}
          <Legibility score={note.legibility} />
          {note.sample && <span className="chip ghost mono">sample data</span>}
        </div>
        <h1>{note.title}</h1>
        <p className="subject mono">{note.subject} · {note.college}</p>
        {note.summary && <p className="body-text">{note.summary}</p>}
        {note.description && note.description !== note.summary && <p className="muted">{note.description}</p>}
        <div className="chips">{(note.topics || []).map((t) => <Link key={t} to={`/?q=${encodeURIComponent(t)}`} className="chip ghost">{t}</Link>)}</div>
        <div className="doubt-foot">
          <Link to={`/profile/${note.authorId}`} className="author"><Avatar name={note.authorName} size={38} /><div><b>{note.authorName}</b><span className="muted small">{timeAgo(note.createdAt)} · {fmtSize(size)}</span></div></Link>
          <div className="foot-actions">
            <button className={'vote-btn' + (a.voted(note) ? ' on' : '')} onClick={() => a.vote(note)} aria-label="Upvote" aria-pressed={a.voted(note)}><ArrowBigUp size={17} /> {note.upvotes.length}</button>
            <button className={'icon-btn' + (a.saved(note) ? ' on' : '')} onClick={() => a.shelve(note)} aria-label="Save to shelf" title="Save to shelf"><Bookmark size={16} /></button>
            <button className="icon-btn" onClick={share} aria-label="Share" title="Share"><Share2 size={16} /></button>
            {!mine && <button className="icon-btn danger" onClick={report} disabled={note.reports?.includes(user.uid)} aria-label="Report" title="Report"><Flag size={16} /></button>}
            {mine && <button className="icon-btn danger" onClick={remove} aria-label="Delete" title="Delete"><Trash2 size={16} /></button>}
            <button className="btn btn-primary btn-sm" disabled={!files} onClick={download}><Download size={15} /> Download</button>
          </div>
        </div>
        {mine && ai && content && pages && (
          <div className="actions left"><button className="btn btn-ghost btn-sm" disabled={!!reading} onClick={aiRead}><ScanEye size={14} /> {reading || (note.aiRead ? 'Redo AI reading' : 'Let AI read this upload')}</button></div>
        )}
      </header>

      {err && <p className="error">{err}</p>}
      <div className="reader">
        <div>{pages ? <Viewer pages={pages} info={content?.pages} page={page} setPage={setPage} /> : !err && <Loader label="Opening file" />}</div>
        <AiPanel note={note} content={content} pages={pages} page={page} ai={ai} openSettings={openSettings} />
      </div>

      <div className="panel senior-link">
        <Users size={22} />
        <div><b>Still stuck on {note.subject}?</b><span className="muted small">Post the doubt on SeniorConnect and a senior can walk you through it.</span></div>
        <a className="btn btn-ghost btn-sm" href={SENIORCONNECT_URL} target="_blank" rel="noreferrer">Ask a senior</a>
      </div>

      {related.length > 0 && (
        <div>
          <h2 className="section-title">More from {note.subject}</h2>
          <div className="related">{related.map((n) => <Link key={n.id} to={`/note/${n.id}`} className="panel"><b>{n.title}</b><span className="mono muted small">{TYPES[n.type]} · {n.upvotes.length} upvotes</span></Link>)}</div>
        </div>
      )}
    </div>
  );
}

export default function NotePage({ openSettings }) {
  const { id } = useParams();
  const note = useWatch((cb) => { cb(undefined); return api.watchNote(id, cb); }, [id]);
  if (note === undefined || (note && note.id !== id)) return <Loader label="Opening note" />;
  if (!note) return <div className="page empty panel"><p>This upload is not available.</p><Link to="/" className="btn btn-primary btn-sm">Back to the vault</Link></div>;
  return <Note key={id} note={note} openSettings={openSettings} />;
}
