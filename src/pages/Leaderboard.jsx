import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import { DEPARTMENTS, POINTS, rankOf } from '../lib/constants.js';
import { contributors } from '../lib/ranking.js';
import Avatar from '../components/Avatar.jsx';
import Loader from '../components/Loader.jsx';

export default function Leaderboard() {
  const { user } = useAuth();
  const { notes } = useLibrary();
  const [dept, setDept] = useState('all');
  if (!notes) return <Loader label="Calculating ranks" />;
  const ranked = contributors(notes.filter((n) => dept === 'all' || n.dept === dept));
  const podium = ranked.slice(0, 3);
  return (
    <div className="page">
      <div className="page-head">
        <div><p className="eyebrow mono">HALL OF ARCHIVISTS</p><h1>Top contributors</h1></div>
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Department"><option value="all">All departments</option>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</select>
      </div>
      {podium.length > 0 && (
        <div className="podium">
          {[1, 0, 2].map((i) => podium[i] && (
            <Link key={podium[i].id} to={`/profile/${podium[i].id}`} className={`panel podium-card p${i + 1}`}>
              <span className="place">#{i + 1}</span><Avatar name={podium[i].name} size={i ? 50 : 68} /><b>{podium[i].name}</b>
              <span className="mono pts">{podium[i].pts} pts</span><span className="muted small">{rankOf(podium[i].pts)}</span>
            </Link>
          ))}
        </div>
      )}
      {ranked.length ? (
        <div className="panel table-wrap">
          <table className="lb">
            <thead><tr><th>#</th><th>Contributor</th><th className="num">Uploads</th><th className="num">Upvotes</th><th className="num hide-sm">Downloads</th><th className="num">Points</th></tr></thead>
            <tbody>{ranked.map((u, i) => (
              <tr key={u.id} className={u.id === user.uid ? 'me-row' : ''}>
                <td className="mono">{i + 1}</td><td><Link to={`/profile/${u.id}`}>{u.name}</Link></td>
                <td className="num">{u.uploads}</td><td className="num">{u.upvotes}</td><td className="num hide-sm">{u.downloads}</td><td className="num mono">{u.pts}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="empty panel"><p>No uploads yet.</p></div>}
      <p className="muted small mono">Upload +{POINTS.upload} · Upvote +{POINTS.upvote} · Download +{POINTS.download}</p>
    </div>
  );
}
