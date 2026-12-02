import { CefrLevel, LEVEL_LABEL, SrsState } from '../lib/core/types';
import { tr } from '../lib/i18n/tr';
import { useTheme } from './theme';
import { Pill } from './ui';

export function LevelBadge({ level }: { level: CefrLevel }) {
  return <Pill label={LEVEL_LABEL[level]} accessibilityLabel={tr.a11y.level(LEVEL_LABEL[level])} />;
}

/** SRS durum rozeti; renk tek başına anlam taşımaz, metin her zaman yanındadır. */
export function StateBadge({ state, learned }: { state: SrsState | null; learned?: boolean }) {
  const t = useTheme();
  if (learned) return <Pill label={tr.srsState.learned} icon="checkmark-circle" color={t.colors.success} bg={t.colors.successSoft} />;
  if (!state || state === 'new') return <Pill label={tr.srsState.new} color={t.colors.textSecondary} bg={t.colors.surfaceRaised} />;
  if (state === 'review') return <Pill label={tr.srsState.review} icon="repeat" color={t.colors.accentText} bg={t.colors.accentSoft} />;
  return (
    <Pill
      label={state === 'relearning' ? tr.srsState.relearning : tr.srsState.learning}
      icon="school-outline"
      color={t.colors.warning}
      bg={t.colors.warningSoft}
    />
  );
}
