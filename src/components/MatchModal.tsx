import { useRef } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useCurrentGroup } from '../hooks/useCurrent';
import { useMovie } from '../hooks/useCatalogData';
import type { Movie } from '../types';
import { Button } from './Button';
import { HeartIcon } from './Icons';
import { Modal } from './Modal';
import { MovieImage } from './MovieImage';

export function MatchModal({ movieId, onClose }: { movieId: string | null; onClose: () => void }) {
  const navigate = useNavigate();
  const group = useCurrentGroup();
  const movie = useMovie(movieId);
  const last = useRef<Movie>();
  if (movie) last.current = movie;
  const shown = movie ?? last.current;

  return (
    <Modal open={!!movie} onClose={onClose} labelledBy="match-title" className="max-w-md">
      {shown && (
        <div className="flex flex-col items-center gap-7 p-10 text-center">
          <motion.h2
            id="match-title"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 14 }}
            className="flex items-center gap-3 text-xl font-bold text-accent"
          >
            <HeartIcon width={28} height={28} /> It&apos;s a match!
          </motion.h2>
          <MovieImage src={shown.poster} alt={`${shown.title} poster`} title={shown.title} className="aspect-[2/3] w-40 rounded-xs shadow-card" />
          <p className="text-sm">
            Everyone in <strong>{group?.name ?? 'your group'}</strong> liked <strong>{shown.title}</strong>. It&apos;s on your watchlist now.
          </p>
          <div className="flex flex-wrap justify-center gap-5">
            <Button
              onClick={() => {
                onClose();
                navigate('/watchlist');
              }}
            >
              Go to watchlist
            </Button>
            <Button variant="secondary" onClick={onClose}>
              Keep swiping
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
