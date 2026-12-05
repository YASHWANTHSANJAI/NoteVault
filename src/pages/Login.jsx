import { useState } from 'react';
import { ScanText, Sparkles, FlaskConical, ShieldCheck } from 'lucide-react';
import { api, DEMO_MODE } from '../lib/api.js';
import Logo from '../components/Logo.jsx';

const friendly = (e) => {
  const c = e?.code || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Email or password is incorrect.';
  if (c.includes('email-already-in-use')) return 'That email already has an account — sign in instead.';
  if (c.includes('weak-password')) return 'Use at least 6 characters for the password.';
  if (c.includes('popup-closed')) return 'Google sign-in was closed before finishing.';
  return e?.message || 'Something went wrong. Try again.';
};

export default function Login() {
  const [mode, setMode] = useState('in');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn) => {
    setErr(''); setBusy(true);
    try { await fn(); } catch (e) { setErr(friendly(e)); setBusy(false); }
  };
  const submit = (e) => {
    e.preventDefault();
    run(() => (mode === 'in' ? api.signInEmail(email, pw) : api.signUpEmail(email, pw)));
  };

  return (
    <div className="login">
      <section className="login-hero">
        <div className="brand big"><Logo size={46} /> <span>Note<b>Vault</b></span></div>
        <p className="eyebrow mono">COLLEGE NOTES + QUESTION PAPER LIBRARY</p>
        <h1>Good notes should outlive the group chat.</h1>
        <p className="lead">Upload class notes and previous year papers. NoteVault reads them, makes handwriting searchable, explains the hard-to-read parts and helps you pick what to study.</p>
        <ul className="feature-list">
          <li><ScanText size={20} /><div><b>Searchable scans</b><span>OCR and AI reading turn photos of pages into text.</span></div></li>
          <li><Sparkles size={20} /><div><b>AI finder and tutor</b><span>Say what you need; get the right material, explained in your language.</span></div></li>
          <li><FlaskConical size={20} /><div><b>Exam Lab</b><span>See which topics keep coming back in question papers.</span></div></li>
        </ul>
      </section>

      <section className="panel login-card">
        <p className="panel-label mono">{mode === 'in' ? 'SIGN IN' : 'CREATE ACCOUNT'}</p>
        <button className="btn btn-google" disabled={busy} onClick={() => run(api.signInGoogle)}>
          <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
          Continue with Google
        </button>
        <div className="divider mono"><span>or email</span></div>
        <form onSubmit={submit} className="stack">
          <label className="field"><span>College email</span>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" autoComplete="email" />
          </label>
          <label className="field"><span>Password</span>
            <input type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="At least 6 characters" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
          </label>
          {err && <p className="error">{err}</p>}
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Connecting…' : mode === 'in' ? 'Sign in' : 'Create account'}</button>
        </form>
        <p className="muted small center">
          {mode === 'in' ? 'New here?' : 'Already have an account?'}{' '}
          <button className="link-btn" onClick={() => { setMode(mode === 'in' ? 'up' : 'in'); setErr(''); }}>
            {mode === 'in' ? 'Create an account' : 'Sign in'}
          </button>
        </p>
        {DEMO_MODE && <p className="demo-note mono"><ShieldCheck size={14} /> Demo mode: any email + password works.</p>}
      </section>
    </div>
  );
}
