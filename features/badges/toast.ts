import { create } from 'zustand';
import { BadgeDef } from '../../lib/core/types';
import type { ActionResult } from '../learning/service';

/** Yeni kazanılan rozetleri sırayla gösteren bildirim kuyruğu (uygulama içi). */
interface ToastState {
  queue: BadgeDef[];
  push: (badges: BadgeDef[]) => void;
  shift: () => void;
}

export const useBadgeToasts = create<ToastState>((set) => ({
  queue: [],
  push: (badges) => set((s) => ({ queue: [...s.queue, ...badges] })),
  shift: () => set((s) => ({ queue: s.queue.slice(1) })),
}));

/** Servis eylemlerinin sonucunu işler: yeni rozet varsa gösterir. */
export function announce(result: ActionResult | undefined | null) {
  if (result?.newBadges.length) useBadgeToasts.getState().push(result.newBadges);
}
