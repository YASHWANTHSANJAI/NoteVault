import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FlaskConical, Sparkles } from 'lucide-react';
import { useLibrary } from '../context/LibraryContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { askAi } from '../lib/ai.js';
import { api } from '../lib/api.js';
import { pageText } from '../lib/process.js';
import { localTopics } from '../lib/topics.js';
import Loader from '../components/Loader.jsx';

export default function ExamLab({ openSettings }) {
  const { notes, ai } = useLibrary();
  const { settings } = useTheme();
  const [subject, setSubject] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const subjects = useMemo(() => [...new Set((notes || []).filter((n) => n.type === 'paper').map((n) => n.subject))].sort(), [notes]);
  if (!notes) return <Loader label="Opening the lab" />;
  const chosen = subject || subjects[0] || '';
  const papers = notes.filter((n) => n.type === 'paper' && n.subject === chosen).slice(0, 8);
  const material = notes.filter((n) => n.type !== 'paper' && n.subject === chosen);

  const run = async () => {
    setBusy(true);
    let out = { topics: localTopics(papers, [...papers, ...material]), plan: '', by: 'count' };
    if (ai) {
      try {
        const input = await Promise.all(papers.map(async (p) => {
          const c = await api.getContent(p.id);
          return { label: `${p.title} ${p.examYear}`, text: c.pages.map(pageText).join('\n') || p.searchText };
        }));
        const { data } = await askAi('papers', { subject: `${chosen} (write the plan in ${settings.aiLang})`, papers: input });
        out = { topics: (data.topics || []).map((t) => ({ ...t, count: Math.max(1, Math.min(papers.length, t.count)) })).sort((a, b) => b.count - a.count), plan: data.plan, by: 'ai' };
      } catch (e) { out.error = e.message; }
    }
    setResult({ ...out, subject: chosen, total: papers.length }); setBusy(false);
  };

  const shown = result?.subject === chosen ? result : null;
  const helpFor = (topic) => material.find((n) => `${n.searchText} ${(n.topics || []).join(' ')}`.toLowerCase().includes(topic.toLowerCase()));

  return (
    <div className="page narrow">
      <div>
        <p className="eyebrow mono">EXAM LAB</p>
        <h1>What keeps coming back?</h1>
        <p className="muted">Compare the previous year papers of a subject and see which topics repeat.</p>
      </div>
      {!subjects.length ? (
        <div className="empty panel"><FlaskConical size={34} /><p>No question papers yet.</p><Link to="/upload" className="btn btn-primary btn-sm">Upload one</Link></div>
      ) : (
        <>
          <div className="panel filters">
            <select value={chosen} onChange={(e) => setSubject(e.target.value)} aria-label="Subject">{subjects.map((s) => <option key={s}>{s}</option>)}</select>
            <span className="muted small">{papers.length} paper{papers.length === 1 ? '' : 's'} found</span>
            <button className="btn btn-primary btn-sm" disabled={busy} onClick={run}><Sparkles size={14} /> {busy ? 'Analysing…' : 'Analyse papers'}</button>
          </div>
          <div className="chips">{papers.map((p) => <Link key={p.id} to={`/note/${p.id}`} className="chip ghost">{p.title}</Link>)}</div>
          {!ai && <p className="muted small">Counting by keywords. <button className="link-btn small" onClick={openSettings}>Add an AI key</button> to group questions by meaning and get a revision order.</p>}
          <div aria-live="polite">
            {shown && (
              <div className="stack">
                {shown.error && <p className="error">AI was unavailable ({shown.error}) so this is a keyword count.</p>}
                {shown.total < 2 && <p className="notice">With only one paper nothing can repeat yet. Upload more years for a useful picture.</p>}
                <div className="panel stack">
                  <p className="panel-label mono">{shown.by === 'ai' ? 'AI ANALYSIS' : 'KEYWORD COUNT'}</p>
                  {shown.topics.map((t) => {
                    const help = helpFor(t.topic);
                    return (
                      <div key={t.topic} className="topic-row">
                        <div className="section-row"><b>{t.topic}</b><span className="mono muted small">in {t.count} of {shown.total}</span></div>
                        <div className="bar"><span style={{ width: `${(t.count / shown.total) * 100}%` }} /></div>
                        {t.sample && <p className="muted small">e.g. {t.sample}</p>}
                        {help && <Link to={`/note/${help.id}`} className="small">Study from: {help.title}</Link>}
                      </div>
                    );
                  })}
                  {!shown.topics.length && <p className="muted">No topics could be picked out.</p>}
                </div>
                {shown.plan && <div className="panel"><p className="panel-label mono">REVISION ORDER</p><p>{shown.plan}</p></div>}
                <p className="muted small">Past papers show patterns, not guarantees. Cover the full syllabus.</p>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
