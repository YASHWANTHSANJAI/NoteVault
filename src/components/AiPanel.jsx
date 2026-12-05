import { useEffect, useState } from 'react';
import { Sparkles, Send, Layers, HelpCircle, Volume2, Square, Copy, ScanEye } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { askAi } from '../lib/ai.js';
import { dataUrl, filtered } from '../lib/images.js';
import { pageText } from '../lib/process.js';
import { AI_LANGS, AI_STYLES } from '../lib/themes.js';
import Markdown from './Markdown.jsx';

const VOICE = { English: 'en-IN', Tamil: 'ta-IN', Hindi: 'hi-IN', Telugu: 'te-IN', Malayalam: 'ml-IN', Kannada: 'kn-IN', Tanglish: 'en-IN' };

function Cards({ cards }) {
  const [flipped, setFlipped] = useState({});
  return (
    <div className="flash-grid">
      {cards.map((c, i) => (
        <button key={i} className={'flash' + (flipped[i] ? ' flipped' : '')} onClick={() => setFlipped({ ...flipped, [i]: !flipped[i] })} aria-pressed={Boolean(flipped[i])}>
          <small className="mono">{flipped[i] ? 'ANSWER' : 'QUESTION'}</small>
          <span>{flipped[i] ? c.a : c.q}</span>
        </button>
      ))}
    </div>
  );
}

function Quiz({ quiz }) {
  const [picked, setPicked] = useState({});
  const score = quiz.filter((q, i) => picked[i] === q.answer).length;
  return (
    <div className="stack">
      {quiz.map((q, i) => (
        <div key={i} className="quiz-q">
          <b>{i + 1}. {q.q}</b>
          {q.options.map((o, j) => {
            const done = picked[i] !== undefined;
            const cls = done && j === q.answer ? ' right-a' : done && picked[i] === j ? ' wrong-a' : '';
            return <button key={j} className={'opt' + cls} disabled={done} onClick={() => setPicked({ ...picked, [i]: j })}>{o}</button>;
          })}
          {picked[i] !== undefined && <p className="muted small">{q.why}</p>}
        </div>
      ))}
      {Object.keys(picked).length === quiz.length && quiz.length > 0 && <p className="success">Score: {score} / {quiz.length}</p>}
    </div>
  );
}

export default function AiPanel({ note, content, pages, page, ai, openSettings }) {
  const { settings, update } = useTheme();
  const toast = useToast();
  const [tab, setTab] = useState('explain');
  const [chat, setChat] = useState([]);
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState('');
  const [look, setLook] = useState(false);
  const [study, setStudy] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const text = (content?.pages || []).map((p) => `[Page ${p.n}]\n${pageText(p)}`).join('\n\n');
  const readable = (content?.pages || []).map(pageText).join('').trim().length;
  const current = content?.pages?.find((p) => p.n === page + 1);
  const weak = Boolean(content) && (!current || current.legibility < 55 || pageText(current).length < 40);

  const ask = async (question, shown, withPage) => {
    if (busy) return;
    setBusy('explain');
    const history = chat.filter((m) => !m.error);
    setChat((c) => [...c, { role: 'user', text: shown }]);
    try {
      // Send the page image too when the text is poor or the student asks the AI to look at it.
      let images = [];
      if ((withPage || look || weak) && pages?.[page]) {
        const c = await pages[page].canvas();
        images = [{ n: page + 1, image: dataUrl(c) }];
        if (weak || withPage) images.push({ n: page + 1, image: dataUrl(filtered(c, 'clarity'), 1200) });
      }
      const r = await askAi('explain', {
        title: note.title, content: text, history, style: settings.aiStyle, language: settings.aiLang, pages: images,
        question: images.length ? `${question || 'Explain this material.'}\n(The attached images are page ${page + 1}${images.length > 1 ? ', original and contrast-boosted' : ''}.)` : question,
      });
      setChat((c) => [...c, { role: 'ai', text: r.text }]);
    } catch (e) { setChat((c) => [...c, { role: 'ai', text: e.message, error: true }]); }
    setBusy('');
  };

  const makeStudy = async () => {
    setBusy('study');
    try { const r = await askAi('study', { title: note.title, content: text, language: settings.aiLang }); setStudy(r.data); }
    catch (e) { toast(e.message, 'error'); }
    setBusy('');
  };

  const speak = (t) => {
    const s = window.speechSynthesis;
    if (!s) return toast('Reading aloud is not supported in this browser', 'info');
    if (speaking) { s.cancel(); return setSpeaking(false); }
    const u = new SpeechSynthesisUtterance(t.replace(/[*#`_]/g, ''));
    u.lang = VOICE[settings.aiLang] || 'en-IN';
    u.onend = u.onerror = () => setSpeaking(false);
    s.cancel(); s.speak(u); setSpeaking(true);
  };
  const copy = (t, msg) => navigator.clipboard.writeText(t).then(() => toast(msg)).catch(() => toast('Could not copy', 'error'));

  return (
    <section className="panel ai-panel">
      <div className="section-row">
        <p className="panel-label mono"><Sparkles size={13} /> VAULT AI</p>
        <div className="tabs">
          {[['explain', 'Tutor'], ['study', 'Practice'], ['text', 'Text']].map(([k, l]) => <button key={k} className={'tab' + (tab === k ? ' on' : '')} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      </div>

      {!ai && tab !== 'text' && (
        <div className="ai-off">
          <p>AI is off. Add a free Gemini key to get explanations, handwriting reading, flashcards and quizzes.</p>
          <button className="btn btn-primary btn-sm" onClick={openSettings}>Set up AI</button>
          {content?.questions?.length > 0 && <><h4>Likely questions {note.sample ? '(sample)' : ''}</h4><ul>{content.questions.map((x) => <li key={x}>{x}</li>)}</ul></>}
        </div>
      )}

      {ai && tab === 'explain' && (
        <div className="stack">
          <div className="row2">
            <select value={settings.aiLang} onChange={(e) => update({ aiLang: e.target.value })} aria-label="Language">{AI_LANGS.map((l) => <option key={l}>{l}</option>)}</select>
            <select value={settings.aiStyle} onChange={(e) => update({ aiStyle: e.target.value })} aria-label="Style">{Object.entries(AI_STYLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          </div>
          {weak && <p className="notice">Page {page + 1} is hard to read, so the AI will look at the image itself.</p>}
          <div className="foot-actions">
            <button className="btn btn-primary btn-sm" disabled={!!busy || !content} onClick={() => ask('', 'Explain these notes', false)}><Sparkles size={14} /> Explain notes</button>
            <button className="btn btn-ghost btn-sm" disabled={!!busy || !pages} onClick={() => ask(`Read page ${page + 1} carefully. First write what it says, then explain it. Mark anything unreadable as [unclear].`, `Read and explain page ${page + 1}`, true)}><ScanEye size={14} /> Read page {page + 1}</button>
            {content?.questions?.length > 0 && <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => ask(`Answer this likely exam question: ${content.questions[0]}`, content.questions[0], false)}><HelpCircle size={14} /> Likely question</button>}
          </div>
          <div className="chat" aria-live="polite">
            {chat.map((m, i) => (
              <div key={i} className={`bubble ${m.role}${m.error ? ' err' : ''}`}>
                {m.role === 'ai' ? <Markdown text={m.text} /> : m.text}
                {m.role === 'ai' && !m.error && (
                  <div className="bubble-tools">
                    <button className="icon-btn sm" onClick={() => speak(m.text)} aria-label={speaking ? 'Stop reading' : 'Read aloud'}>{speaking ? <Square size={12} /> : <Volume2 size={13} />}</button>
                    <button className="icon-btn sm" onClick={() => copy(m.text, 'Copied')} aria-label="Copy"><Copy size={12} /></button>
                  </div>
                )}
              </div>
            ))}
            {busy === 'explain' && <div className="bubble ai typing" aria-label="Thinking"><i /><i /><i /></div>}
          </div>
          <form className="ask-row" onSubmit={(e) => { e.preventDefault(); const t = q.trim(); if (t && !busy) { setQ(''); ask(t, t, false); } }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={500} placeholder="Ask about these notes…" aria-label="Question" />
            <button className="btn btn-primary btn-sm" disabled={!!busy || !q.trim()} aria-label="Send"><Send size={15} /></button>
          </form>
          <label className="check"><input type="checkbox" checked={look} onChange={(e) => setLook(e.target.checked)} /> Also show the AI the page I am viewing</label>
          <p className="muted small">AI can make mistakes, especially with faint writing. Check against the page.</p>
        </div>
      )}

      {ai && tab === 'study' && (
        <div className="stack">
          <button className="btn btn-primary btn-sm" disabled={!!busy || readable < 80} onClick={makeStudy}><Layers size={14} /> {busy === 'study' ? 'Building…' : study ? 'Make a new set' : 'Make flashcards and quiz'}</button>
          {readable < 80 && <p className="notice">There is not enough readable text. Use “Read page” in the Tutor tab instead.</p>}
          {study && <><h4>Flashcards</h4><Cards key={study.cards?.[0]?.q} cards={study.cards || []} /><h4>Quiz</h4><Quiz key={study.quiz?.[0]?.q} quiz={study.quiz || []} /></>}
        </div>
      )}

      {tab === 'text' && (
        <div className="stack">
          <div className="section-row"><span className="muted small">Page {page + 1} · {current?.aiText ? 'read by AI' : current?.text ? 'extracted text' : 'no text'}</span>
            <button className="link-btn small" onClick={() => copy(text, 'All text copied')}><Copy size={12} /> Copy all</button></div>
          <pre className="page-text">{current ? pageText(current) || 'No text was found on this page.' : 'No text is stored for this page.'}</pre>
        </div>
      )}
    </section>
  );
}
