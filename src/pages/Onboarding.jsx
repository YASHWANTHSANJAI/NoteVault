import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import ProfileFields, { cleanProfile } from '../components/ProfileFields.jsx';
import { DEFAULT_COLLEGE } from '../lib/constants.js';
import Logo from '../components/Logo.jsx';

export default function Onboarding() {
  const { user } = useAuth();
  const [f, setF] = useState({ name: user.name || '', college: DEFAULT_COLLEGE, dept: 'ECE', semester: '1', bio: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) return setErr('Please enter your name.');
    setBusy(true);
    try { await api.createProfile(user.uid, cleanProfile(f)); }
    catch (e2) { setErr(e2.message); setBusy(false); }
  };

  return (
    <div className="onboard">
      <form className="panel onboard-card stack" onSubmit={submit}>
        <div className="brand"><Logo /> <span>Note<b>Vault</b></span></div>
        <p className="panel-label mono">PROFILE SETUP</p>
        <h2>Set up your vault</h2>
        <ProfileFields value={f} onChange={setF} />
        {err && <p className="error">{err}</p>}
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Enter NoteVault'}</button>
        <button type="button" className="link-btn small" onClick={() => api.signOut()}>Use a different account</button>
      </form>
    </div>
  );
}
