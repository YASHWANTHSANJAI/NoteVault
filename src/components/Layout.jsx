import { useLayoutEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import { LibraryBig, Sparkles, FlaskConical, Bookmark, Trophy, Upload, LogOut, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api, DEMO_MODE } from '../lib/api.js';
import Avatar from './Avatar.jsx';
import Logo from './Logo.jsx';
import { SENIORCONNECT_URL } from '../lib/constants.js';

const NAV = [
  { to: '/', label: 'Library', icon: LibraryBig, end: true },
  { to: '/finder', label: 'AI Finder', icon: Sparkles },
  { to: '/exam-lab', label: 'Exam Lab', icon: FlaskConical },
  { to: '/shelf', label: 'Shelf', icon: Bookmark },
  { to: '/leaderboard', label: 'Ranks', icon: Trophy },
];

export default function Layout({ children, openSettings }) {
  const { user, profile } = useAuth();
  const { pathname } = useLocation();
  const navRef = useRef(null);
  const [pill, setPill] = useState(null);
  const [scrolled, setScrolled] = useState(false);

  // Liquid pill that glides to the active nav item.
  useLayoutEffect(() => {
    const place = () => {
      const el = navRef.current?.querySelector('.nav-link.active');
      setPill(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
    };
    place();
    const ro = new ResizeObserver(place);
    if (navRef.current) ro.observe(navRef.current);
    document.fonts?.ready.then(place);
    return () => ro.disconnect();
  }, [pathname]);

  useLayoutEffect(() => {
    const on = () => setScrolled(scrollY > 8);
    on(); addEventListener('scroll', on, { passive: true });
    return () => removeEventListener('scroll', on);
  }, []);

  useLayoutEffect(() => { scrollTo({ top: 0, behavior: 'instant' }); }, [pathname]);

  return (
    <div className="shell">
      {DEMO_MODE && (
        <div className="demo-bar mono">
          DEMO MODE · data is saved only in this browser · add Firebase keys to go live
          <button className="link-btn" onClick={() => confirm('Reset all demo data?') && api.resetDemo()}>reset demo</button>
        </div>
      )}
      <header className={'topbar' + (scrolled ? ' scrolled' : '')}>
        <Link to="/" className="brand"><Logo /> <span>Note<b>Vault</b></span></Link>
        <nav className="nav" ref={navRef}>
          {pill && <span className="nav-pill" style={{ transform: `translateX(${pill.left}px)`, width: pill.width }} aria-hidden="true" />}
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} aria-label={label} title={label} className={({ isActive }) => 'nav-link' + (isActive ? ' active' : '')}>
              <Icon size={17} /> <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="topbar-right">
          <Link to="/upload" className="btn btn-primary btn-sm" aria-label="Upload"><Upload size={16} /> <span>Upload</span></Link>
          <button className="icon-btn spin-hover" title="Customise theme" aria-label="Customise theme" onClick={openSettings}><SlidersHorizontal size={18} /></button>
          <Link to={`/profile/${user.uid}`} className="me" title="Your profile">
            <Avatar name={profile.name} size={36} />
          </Link>
          <button className="icon-btn signout" title="Sign out" aria-label="Sign out" onClick={() => api.signOut()}><LogOut size={18} /></button>
        </div>
      </header>
      <main className="main">
        <div className="route" key={pathname}>{children}</div>
      </main>
      <footer className="footer mono">NoteVault · good notes should never disappear · <a href={SENIORCONNECT_URL} target="_blank" rel="noreferrer">SeniorConnect</a></footer>
    </div>
  );
}
