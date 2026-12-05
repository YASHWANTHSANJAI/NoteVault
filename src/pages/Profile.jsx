import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Pencil, LogOut } from 'lucide-react';
import { useAuth, useWatch } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { RANKS, rankOf } from '../lib/constants.js';
import { contributors } from '../lib/ranking.js';
import ProfileFields, { cleanProfile } from '../components/ProfileFields.jsx';
import NoteCard from '../components/NoteCard.jsx';
import Avatar from '../components/Avatar.jsx';
import Loader from '../components/Loader.jsx';

export default function Profile() {
  const { uid } = useParams();
  const { user } = useAuth();
  const { notes } = useLibrary();
  const toast = useToast();
  const p = useWatch((cb) => { cb(undefined); return api.watchUser(uid, cb); }, [uid]);
  const [form, setForm] = useState(null);
  if (p === undefined || !notes) return <Loader label="Loading profile" />;
  if (!p) return <div className="page empty panel"><p>Profile not found.</p></div>;
  const mine = uid === user.uid;
  const own = notes.filter((n) => n.authorId === uid);
  const s = contributors(own)[0] || { pts: 0, uploads: 0, upvotes: 0, downloads: 0 };
  const next = [...RANKS].reverse().find((r) => r.min > s.pts);

  const save = async (e) => {
    e.preventDefault();
    try { await api.updateProfile(uid, cleanProfile(form)); setForm(null); toast('Profile updated'); }
    catch (e2) { toast(e2.message, 'error'); }
  };

  return (
    <div className="page">
      <div className="panel profile-hero">
        <Avatar name={p.name} size={96} />
        <div className="profile-info">
          <p className="eyebrow mono">{p.dept} · SEMESTER {p.semester}</p>
          <h1>{p.name}</h1>
          <p className="muted small">{p.college}</p>
          {p.bio && <p className="bio">{p.bio}</p>}
          {mine && !form && <div className="actions left">
            <button className="btn btn-ghost btn-sm" onClick={() => setForm({ name: p.name, college: p.college, dept: p.dept, semester: p.semester, bio: p.bio || '' })}><Pencil size={14} /> Edit</button>
            <button className="btn btn-ghost btn-sm" onClick={() => api.signOut()}><LogOut size={14} /> Sign out</button>
          </div>}
        </div>
        <div className="rank-box">
          <span className="rank-name">{rankOf(s.pts)}</span>
          <span className="mono">{s.pts} pts</span>
          <div className="bar"><span style={{ width: `${next ? Math.min(100, (s.pts / next.min) * 100) : 100}%` }} /></div>
          <small className="muted">{next ? `${next.min - s.pts} to ${next.name}` : 'Top rank'}</small>
        </div>
      </div>
      {form && <form className="panel stack" onSubmit={save}><ProfileFields value={form} onChange={setForm} /><div className="actions"><button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm(null)}>Cancel</button><button className="btn btn-primary btn-sm">Save</button></div></form>}
      <div className="stat-grid">
        {[['Uploads', s.uploads], ['Upvotes', s.upvotes], ['Downloads', s.downloads], ['Points', s.pts]].map(([l, v]) => <div key={l} className="panel stat"><b>{v}</b><span>{l}</span></div>)}
      </div>
      <h2 className="section-title">{mine ? 'My uploads' : 'Uploads'}</h2>
      {own.length ? <div className="note-grid">{own.map((n) => <NoteCard key={n.id} note={n} />)}</div> : <div className="empty panel"><p>No uploads yet.</p></div>}
    </div>
  );
}
