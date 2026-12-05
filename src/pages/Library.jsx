import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Upload, Inbox, ChevronRight, Sparkles, LayoutGrid, List } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { DEPARTMENTS, SEMESTERS, TYPES } from '../lib/constants.js';
import { search, snippet, quality } from '../lib/search.js';
import NoteCard from '../components/NoteCard.jsx';
import Loader from '../components/Loader.jsx';

const uniq = (l) => [...new Set(l)].sort();

export default function Library() {
  const { profile } = useAuth();
  const { notes, error } = useLibrary();
  const { settings, update } = useTheme();
  const [params, setParams] = useSearchParams();
  const get = (k) => params.get(k) || '';
  const q = get('q'), college = get('college'), dept = get('dept'), sem = get('sem'), subject = get('subject'), type = get('type'), sort = get('sort') || 'new';
  // Filters live in the URL, so a filtered view can be shared as a link.
  const set = (patch) => setParams((p) => {
    const n = new URLSearchParams(p);
    Object.entries(patch).forEach(([k, v]) => (v ? n.set(k, v) : n.delete(k)));
    return n;
  }, { replace: true });

  const scoped = useMemo(() => (notes || []).filter((n) =>
    (!college || n.college === college) && (!dept || n.dept === dept) && (!sem || n.semester === sem)), [notes, college, dept, sem]);
  const subjects = useMemo(() => uniq(scoped.map((n) => n.subject)), [scoped]);

  const list = useMemo(() => {
    let l = scoped.filter((n) => (!subject || n.subject === subject) && (!type || n.type === type));
    if (q.trim()) l = search(l, q);
    if (sort === 'top') l = [...l].sort((a, b) => b.upvotes.length - a.upvotes.length || quality(b) - quality(a));
    else if (sort === 'downloads') l = [...l].sort((a, b) => b.downloads - a.downloads);
    else if (sort === 'clear') l = [...l].sort((a, b) => (b.legibility ?? 0) - (a.legibility ?? 0));
    return l;
  }, [scoped, subject, type, q, sort]);

  if (!notes) return <Loader label="Opening the vault" />;
  const best = list.reduce((top, n) => (n.upvotes.length > (top?.upvotes.length || 0) ? n : top), null);

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow mono">THE VAULT</p>
          <h1>What are we studying, {profile.name.split(' ')[0]}?</h1>
        </div>
        <div className="stat-strip mono">
          <div><b>{notes.length}</b><span>uploads</span></div>
          <div className="warn"><b>{notes.filter((n) => n.type === 'paper').length}</b><span>papers</span></div>
          <div className="ok"><b>{uniq(notes.map((n) => n.subject)).length}</b><span>subjects</span></div>
        </div>
      </div>

      <div className="panel filters">
        <label className="search">
          <Search size={17} />
          <input value={q} onChange={(e) => set({ q: e.target.value })} placeholder="Search inside notes: butterfly diagram, AVL…" aria-label="Search" />
        </label>
        <select value={college} onChange={(e) => set({ college: e.target.value, subject: '' })} aria-label="College">
          <option value="">All colleges</option>
          {uniq(notes.map((n) => n.college)).map((c) => <option key={c}>{c}</option>)}
        </select>
        <select value={dept} onChange={(e) => set({ dept: e.target.value, subject: '' })} aria-label="Department">
          <option value="">All departments</option>
          {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={sem} onChange={(e) => set({ sem: e.target.value, subject: '' })} aria-label="Semester">
          <option value="">All semesters</option>
          {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
        </select>
        <select value={sort} onChange={(e) => set({ sort: e.target.value })} aria-label="Sort">
          <option value="new">{q ? 'Best match' : 'Newest'}</option>
          <option value="top">Most upvoted</option>
          <option value="downloads">Most downloaded</option>
          <option value="clear">Easiest to read</option>
        </select>
        <div className="tabs">
          <button className={'tab' + (!type ? ' on' : '')} onClick={() => set({ type: '' })}>All</button>
          {Object.entries(TYPES).map(([k, t]) => <button key={k} className={'tab' + (type === k ? ' on' : '')} onClick={() => set({ type: k })}>{t}</button>)}
        </div>
      </div>

      <div className="shelf-row">
        <nav className="crumbs mono" aria-label="Location">
          <button onClick={() => set({ college: '', dept: '', sem: '', subject: '' })}>Vault</button>
          {college && <><ChevronRight size={12} /><button onClick={() => set({ dept: '', sem: '', subject: '' })}>{college}</button></>}
          {dept && <><ChevronRight size={12} /><button onClick={() => set({ sem: '', subject: '' })}>{dept}</button></>}
          {sem && <><ChevronRight size={12} /><button onClick={() => set({ subject: '' })}>Sem {sem}</button></>}
          {subject && <><ChevronRight size={12} /><span>{subject}</span></>}
        </nav>
        <button className="icon-btn sm" onClick={() => update({ layout: settings.layout === 'grid' ? 'list' : 'grid' })} aria-label="Switch layout">
          {settings.layout === 'grid' ? <List size={15} /> : <LayoutGrid size={15} />}
        </button>
      </div>
      <div className="tag-pick subjects">
        {subjects.map((s) => <button key={s} className={'chip pick' + (subject === s ? ' on' : '')} onClick={() => set({ subject: subject === s ? '' : s })}>{s} <em>{scoped.filter((n) => n.subject === s).length}</em></button>)}
      </div>

      {error && <p className="error">Could not load the library: {error.message}</p>}
      {list.length ? (
        <div className="note-grid">{list.map((n) => <NoteCard key={n.id} note={n} extra={q ? snippet(n, q) : null} top={best?.id === n.id} />)}</div>
      ) : (
        <div className="empty panel">
          <Inbox size={34} />
          <p>Nothing here yet.</p>
          <div className="foot-actions">
            <Link to={`/finder?need=${encodeURIComponent(q)}`} className="btn btn-ghost btn-sm"><Sparkles size={16} /> Ask the AI finder</Link>
            <Link to="/upload" className="btn btn-primary btn-sm"><Upload size={16} /> Upload the first one</Link>
          </div>
        </div>
      )}
    </div>
  );
}
