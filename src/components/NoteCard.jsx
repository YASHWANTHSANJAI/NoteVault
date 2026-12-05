import { Link } from 'react-router-dom';
import { ArrowBigUp, FileText, FileQuestion, FlaskConical, PenLine, ListChecks, Download, Bookmark, Eye } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { TYPES, legibilityLabel, timeAgo } from '../lib/constants.js';

export const TYPE_ICONS = { notes: FileText, paper: FileQuestion, lab: FlaskConical, assignment: PenLine, syllabus: ListChecks };

export function Legibility({ score }) {
  const l = legibilityLabel(score);
  return <span className={`chip leg ${l.tone}`} title={score == null ? '' : `Readability ${score}/100`}><Eye size={11} /> {l.text}</span>;
}

export function useNoteActions() {
  const { user, profile } = useAuth();
  const toast = useToast();
  const guard = (p) => p.catch((e) => toast(e.message, 'error'));
  return {
    voted: (n) => n.upvotes?.includes(user.uid),
    saved: (n) => profile.shelf?.includes(n.id),
    vote: (n) => {
      if (n.authorId === user.uid) return toast('You cannot upvote your own upload', 'info');
      guard(api.vote(n.id, user.uid, !n.upvotes.includes(user.uid)));
    },
    shelve: (n) => {
      const on = !profile.shelf?.includes(n.id);
      guard(api.shelve(user.uid, n.id, on).then(() => toast(on ? 'Added to your shelf' : 'Removed from your shelf')));
    },
  };
}

export default function NoteCard({ note: n, extra, top }) {
  const a = useNoteActions();
  const Icon = TYPE_ICONS[n.type] || FileText;
  return (
    <article className="note-card">
      <div className="card-top">
        <span className="type-badge"><Icon size={18} /></span>
        <div className="card-kind mono">{TYPES[n.type]}{n.examYear ? ` · ${n.examYear}` : ''}<small>{n.dept} · Sem {n.semester}</small></div>
        {top && <span className="chip best mono">TOP</span>}
        <button className={'icon-btn sm' + (a.saved(n) ? ' on' : '')} onClick={() => a.shelve(n)} aria-label="Save to shelf" aria-pressed={a.saved(n)}><Bookmark size={15} /></button>
      </div>
      <div className="card-main">
        <h3><Link to={`/note/${n.id}`} className="stretch">{n.title}</Link></h3>
        <p className="subject mono">{n.subject}</p>
        <p className="snippet">{extra || n.summary || n.description || 'No summary yet.'}</p>
        <div className="chips">
          <Legibility score={n.legibility} />
          {n.aiRead && <span className="chip mono">AI read</span>}
          {n.sample && <span className="chip ghost mono">sample</span>}
          {(n.topics || []).slice(0, 3).map((t) => <span key={t} className="chip ghost">{t}</span>)}
        </div>
      </div>
      <div className="card-foot">
        <button className={'vote-btn sm' + (a.voted(n) ? ' on' : '')} onClick={() => a.vote(n)} aria-label="Upvote" aria-pressed={a.voted(n)}><ArrowBigUp size={16} /> {n.upvotes?.length || 0}</button>
        <span className="meta mono"><Download size={12} /> {n.downloads || 0}</span>
        <span className="meta mono">{n.pageCount} pg</span>
        <span className="meta mono by">{n.authorName} · {timeAgo(n.createdAt)}</span>
      </div>
    </article>
  );
}
