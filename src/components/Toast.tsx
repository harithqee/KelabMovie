import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useUI } from '../store/useUI';
import { motionSeconds } from '../theme/tokens';

export function Toast() {
  const toast = useUI((s) => s.toast);
  const clear = useUI((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(clear, 2800);
    return () => window.clearTimeout(t);
  }, [toast, clear]);

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] md:bottom-8 flex justify-center px-page">
      <AnimatePresence>
        {toast && (
          <motion.p
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: motionSeconds.fast }}
            className="rounded-full border border-accent bg-surface-strong px-8 py-3 text-sm shadow-card"
          >
            {toast.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
