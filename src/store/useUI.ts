import { create } from 'zustand';

// Short-lived UI state. Not persisted.
interface UIState {
  detailsId: string | null;
  /** When true, the details window opens with the review form already showing. */
  detailsWriteReview: boolean;
  openDetails: (movieId: string, writeReview?: boolean) => void;
  closeDetails: () => void;
  toast: { id: number; text: string } | null;
  showToast: (text: string) => void;
  clearToast: () => void;
}

export const useUI = create<UIState>()((set) => ({
  detailsId: null,
  detailsWriteReview: false,
  openDetails: (movieId, writeReview = false) => set({ detailsId: movieId, detailsWriteReview: writeReview }),
  closeDetails: () => set({ detailsId: null, detailsWriteReview: false }),
  toast: null,
  showToast: (text) => set({ toast: { id: Date.now(), text } }),
  clearToast: () => set({ toast: null }),
}));
