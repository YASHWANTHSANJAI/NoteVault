import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, Wand2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { askAi, aiAvailable } from '../lib/ai.js';
import { recommend, quality } from '../lib/search.js';
import NoteCard from '../components/NoteCard.jsx';
import Loader from '../components/Loader.jsx';

const IDEAS = ['DSP question papers for sem 5', 'I am weak in FFT, need easy notes', 'VLSI CMOS inverter notes', 'Data structures revision before tomorrow'];

export default function Finder() {
  const { profile } = useAuth();
  const { notes, ai } = useLibrary();
  const [params, setParams] = useSearchParams();
  const [need, setNeed] = useState(params.get('need') || '');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const run = async (text) => {
    const wanted = text.trim();
    if (!wanted || busy) return;
    setBusy(true); setResult(null); setParams({ need: wanted }, { replace: true });
    const local = recommend(notes, wanted, { dept: profile.dept });
    let out = { picks: local.map((r) => ({ note: r.note, match: r.match, why: r.reasons.join(' · ') })), plan: '', by: 'smart' };
    if (await aiAvailable()) {
      // The AI chooses from a local shortlist; if keywords miss (other language, vague wording) it sees the best-rated notes too.
      const pool = [...new Set([...recommend(notes, wanted, { dept: profile.dept }, 10).map((r) => r.note), ...[...notes].sort((a, b) => quality(b) - quality(a))])].slice(0, 14);
      try {
        const { data } = await askAi('find', {
          need: `${wanted}\n(Student: ${profile.dept}, semester ${profile.semester})`,
          candidates: pool.map((n) => ({ id: n.id, title: n.title, type: n.type, subject: n.subject, dept: n.dept, semester: n.semester, year: n.examYear, summary: (n.summary || n.searchText || '').slice(0, 300), topics: n.topics, upvotes: n.upvotes.length, legibility: n.legibility })),
        });
        out = {
          picks: (data.picks || []).map((p) => ({ note: pool.find((n) => n.id === p.id), match: Math.max(0, Math.min(100, p.match)), why: p.why })).filter((p) => p.note),
          plan: data.plan, by: 'ai',
        };
      } catch (e) { out.error = e.message; }
    }
    setResult(out); setBusy(false);
  };

  // A shared or linked search (?need=…) runs once when the library has loaded.
  const auto = useRef(false);
  useEffect(() => {
    if (!notes || auto.current) return;
    auto.current = true;
    if (params.get('need')) run(params.get('need'));
  }, [Boolean(notes)]);

  if (!notes) return <Loader label="Opening the vault" />;

  return (
    <div className="page">
      <div>
        <p className="eyebrow mono">AI FINDER</p>
        <h1>Tell me what you need</h1>
      </div>
      <form className="panel finder-box stack" onSubmit={(e) => { e.preventDefault(); run(need); }}>
        <textarea rows={2} maxLength={500} value={need} onChange={(e) => setNeed(e.target.value)} aria-label="What do you need"
          placeholder="e.g. I have the DSP exam on Monday and I don't understand FFT"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(need); } }} />
        <div className="section-row">
          <div className="tag-pick">{IDEAS.map((i) => <button type="button" key={i} className="chip pick" onClick={() => { setNeed(i); run(i); }}>{i}</button>)}</div>
          <button className="btn btn-primary" disabled={busy || !need.trim()}><Wand2 size={16} /> Find it</button>
        </div>
        <p className="muted small">{ai ? 'AI picks from the library and explains each choice.' : 'Smart matching is on (no AI key). Add a free Gemini key in Customise → AI for explained picks and a study plan.'}</p>
      </form>

      <div aria-live="polite">
        {busy && <Loader label="Matching material" />}
        {result && (
          <>
            {result.error && <p className="error">AI was unavailable ({result.error}) so these are smart matches.</p>}
            {result.plan && <div className="panel plan"><p className="panel-label mono"><Sparkles size={13} /> STUDY PLAN</p><p>{result.plan}</p></div>}
            <h2 className="section-title">{result.picks.length ? `${result.by === 'ai' ? 'AI picks' : 'Best matches'} (${result.picks.length})` : 'No match yet'}</h2>
            {result.picks.length ? (
              <div className="note-grid">
                {result.picks.map((p) => (
                  <div className="pick" key={p.note.id}>
                    <div className="match"><span className="mono">{p.match}% match</span><div className="bar"><span style={{ width: `${p.match}%` }} /></div><p>{p.why}</p></div>
                    <NoteCard note={p.note} />
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty panel"><p>Nothing in the vault fits that yet.</p><Link to="/upload" className="btn btn-primary btn-sm">Upload it for others</Link></div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
