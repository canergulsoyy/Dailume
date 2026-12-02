import { create } from 'zustand';
import { CefrLevel, Goal } from '../../lib/core/types';

/** Onboarding taslağı: son adımda profil olarak user.db'ye yazılır. */
interface OnboardingDraft {
  goal: Goal;
  level: CefrLevel;
  dailyNewWords: number;
  set: (p: Partial<Omit<OnboardingDraft, 'set'>>) => void;
}

export const useOnboarding = create<OnboardingDraft>((set) => ({
  goal: 'general',
  level: 'preA1',
  dailyNewWords: 5,
  set: (p) => set(p),
}));
