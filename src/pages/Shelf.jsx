import { Link } from 'react-router-dom';
import { Bookmark } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useLibrary } from '../context/LibraryContext.jsx';
import NoteCard from '../components/NoteCard.jsx';
import Loader from '../components/Loader.jsx';

export default function Shelf() {
  const { profile } = useAuth();
  const { notes } = useLibrary();
  if (!notes) return <Loader label="Dusting your shelf" />;
  const saved = notes.filter((n) => profile.shelf?.includes(n.id));
  return (
    <div className="page">
      <div><p className="eyebrow mono">MY SHELF</p><h1>Saved for later</h1></div>
      {saved.length ? <div className="note-grid">{saved.map((n) => <NoteCard key={n.id} note={n} />)}</div>
        : <div className="empty panel"><Bookmark size={34} /><p>Tap the bookmark on any upload to keep it here.</p><Link to="/" className="btn btn-primary btn-sm">Browse the vault</Link></div>}
    </div>
  );
}
