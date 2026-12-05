import { lazy, Suspense, useCallback, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useAuth } from './context/AuthContext.jsx';
import { LibraryProvider } from './context/LibraryContext.jsx';
import Loader from './components/Loader.jsx';
import Layout from './components/Layout.jsx';
import NanoBackground from './components/NanoBackground.jsx';
import SettingsDrawer from './components/SettingsDrawer.jsx';
import Login from './pages/Login.jsx';
import Onboarding from './pages/Onboarding.jsx';
import Library from './pages/Library.jsx';
import Finder from './pages/Finder.jsx';
import Shelf from './pages/Shelf.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';

const Upload = lazy(() => import('./pages/Upload.jsx'));
const NotePage = lazy(() => import('./pages/NotePage.jsx'));
const ExamLab = lazy(() => import('./pages/ExamLab.jsx'));

function Screen({ user, profile, openSettings }) {
  if (user === undefined || (user && profile === undefined)) return <Loader />;
  if (!user || !profile) {
    return (
      <>
        {!user ? <Login /> : <Onboarding />}
        <button className="fab" onClick={openSettings} aria-label="Customise theme"><SlidersHorizontal size={20} /></button>
      </>
    );
  }
  return (
    <LibraryProvider uid={user.uid}>
      <Layout openSettings={openSettings}>
        <Suspense fallback={<Loader label="Assembling" />}>
          <Routes>
            <Route path="/" element={<Library />} />
            <Route path="/finder" element={<Finder />} />
            <Route path="/upload" element={<Upload openSettings={openSettings} />} />
            <Route path="/note/:id" element={<NotePage openSettings={openSettings} />} />
            <Route path="/exam-lab" element={<ExamLab openSettings={openSettings} />} />
            <Route path="/shelf" element={<Shelf />} />
            <Route path="/leaderboard" element={<Leaderboard />} />
            <Route path="/profile/:uid" element={<Profile />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </Layout>
    </LibraryProvider>
  );
}

export default function App() {
  const { user, profile } = useAuth();
  const [drawer, setDrawer] = useState(false);
  const open = useCallback(() => setDrawer(true), []);
  const close = useCallback(() => setDrawer(false), []);
  return (
    <>
      <NanoBackground />
      <Screen user={user} profile={profile} openSettings={open} />
      <SettingsDrawer open={drawer} onClose={close} />
    </>
  );
}
