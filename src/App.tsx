import { useEffect } from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { DoodleBackdrop } from './components/DoodleBackdrop';
import { MovieDetailsModal } from './components/MovieDetailsModal';
import { Navbar } from './components/Navbar';
import { EmptyState, Page } from './components/Page';
import { Toast } from './components/Toast';
import { useCatalog } from './store/useCatalog';
import { useResolveSyncedMovies } from './hooks/useCatalogData';
import { initFirebaseSession, useSession } from './lib/sync';
import { Skeleton, SkeletonPoster, SkeletonStatus } from './components/Skeleton';
import GroupsPage from './pages/GroupsPage';
import HomePage from './pages/HomePage';
import ProfilePage from './pages/ProfilePage';
import SearchPage from './pages/SearchPage';
import SwipePage from './pages/SwipePage';
import WatchlistPage from './pages/WatchlistPage';
import ReviewsPage from './pages/ReviewsPage';
import LoginPage from './pages/LoginPage';
import TasteMatchPage from './pages/TasteMatchPage';

function Footer() {
  const source = useCatalog((s) => s.source);
  return (
    <footer className="px-page pb-10 text-sm text-text-secondary">
      {source === 'tmdb'
        ? 'Movie data and images from TMDB. This product uses the TMDB API but is not endorsed or certified by TMDB.'
        : 'Showing sample movies. Add a TMDB key in .env.local to load real ones.'}
    </footer>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  useEffect(() => {
    useCatalog.getState().load();
    initFirebaseSession();
  }, []);

  return (
    // reducedMotion="user": Framer skips transform animations when the OS asks for less motion.
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollToTop />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-5 focus:top-5 focus:z-[70] focus:rounded-sm focus:bg-text-primary focus:px-7 focus:py-3 focus:font-bold focus:text-surface-base"
        >
          Skip to content
        </a>
        <Routes>
          {/* Standalone: no navbar or footer. */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<AppShell />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
}

/** Rough shape of the home page (navbar, hero, poster rows) while your groups load. */
function AppSkeleton() {
  return (
    <main id="main" className="min-h-screen" aria-busy>
      <SkeletonStatus label="Loading your groups" />
      <div aria-hidden className="flex h-16 items-center gap-6 px-6 md:px-12">
        <Skeleton className="h-6 w-28" />
        <div className="hidden flex-1 gap-5 md:flex">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-4 w-16" />
          ))}
        </div>
        <Skeleton className="ml-auto h-9 w-9 rounded-full" />
      </div>
      <Skeleton className="h-[50vh] w-full rounded-none" />
      <div className="space-y-10 px-6 py-10 md:px-12">
        {[0, 1].map((row) => (
          <div key={row} className="space-y-4">
            <Skeleton className="h-5 w-48" />
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className={i >= 4 ? 'max-md:hidden' : i === 3 ? 'max-sm:hidden' : ''}>
                  <SkeletonPoster />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}

function AppShell() {
  const status = useSession((s) => s.status);
  useResolveSyncedMovies();
  const { pathname } = useLocation();
  if (status === 'signed-out') return <Navigate to="/login" replace state={{ from: pathname }} />;
  if (status === 'loading') return <AppSkeleton />;
  return (
    <>
      <DoodleBackdrop />
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/swipe" element={<SwipePage />} />
        <Route path="/reviews" element={<ReviewsPage />} />
        <Route path="/watchlist" element={<WatchlistPage />} />
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
        <Route path="/groups" element={<GroupsPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/match" element={<TasteMatchPage />} />
        <Route
          path="*"
          element={
            <Page title="Page not found">
              <EmptyState title="Nothing playing here" text="That page doesn't exist." action={{ to: '/', label: 'Back to home' }} />
            </Page>
          }
        />
      </Routes>
      <Footer />
      <MovieDetailsModal />
      <Toast />
    </>
  );
}
