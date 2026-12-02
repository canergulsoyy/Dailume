import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../components/theme';
import { Card, ErrorState, IconButton, IconName, ListRow, LoadingState, ProgressBar, SectionHeader, Text } from '../../components/ui';
import { useFocusData } from '../../features/app/useFocusData';
import { categoryProgress, levelProgress } from '../../features/progress/queries';
import { formatDateTr } from '../../lib/core/format';
import { LEVEL_LABEL } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { badgeProgress } from '../../lib/badges';
import { buildHeatmap, displayStreak, weeklyBars } from '../../lib/progress';

/**
 * İlerleme ekranı (PLAN 5.9): seri (güncel / en uzun / dondurma), 12 haftalık aktivite ısı haritası,
 * haftalık çubuk grafik, seviye ve kategori bazlı öğrenilen, zor kelimeler, rozetler (5.10).
 */
export default function ProfileScreen() {
  const t = useTheme();
  const router = useRouter();
  const { data, error, loading, reload } = useFocusData((s) => {
    const today = s.learning.today();
    const stats = s.user.getDailyStatsSince(new Date(Date.now() - 90 * 86_400_000).toISOString().slice(0, 10));
    const streak = s.user.getStreak();
    const defs = s.content.getBadgeDefs();
    const earned = new Map(s.user.getEarnedBadges().map((b) => [b.badgeId, b.earnedAt]));
    const badgeStats = s.learning.badgeStats();
    return {
      today,
      streak,
      currentStreak: displayStreak(streak, today),
      totalXp: s.user.totalXp(),
      learned: s.user.getLearnedWordIds().length,
      heat: buildHeatmap(stats, today),
      week: weeklyBars(stats, today),
      levels: levelProgress(s),
      categories: categoryProgress(s).sort((a, b) => b.learned / b.total - a.learned / a.total),
      hard: s.learning.hardWords().slice(0, 10),
      badges: defs.map((d) => ({ def: d, earnedAt: earned.get(d.id), progress: badgeProgress(d.rule, badgeStats) })),
    };
  });

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={reload} />;
  const maxWeek = Math.max(1, ...data.week.map((d) => d.xp));
  const CELL = 14;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title1" accessibilityRole="header">
          {tr.progress.title}
        </Text>
        <IconButton icon="settings-outline" label={tr.progress.settings} onPress={() => router.push('/settings')} />
      </View>

      {/* Özet */}
      <View style={{ flexDirection: 'row', gap: t.space.md, marginTop: t.space.lg }}>
        <Stat icon="flame" color={t.colors.streak} value={String(data.currentStreak)} label={`${tr.progress.current} · ${tr.progress.longest} ${data.streak.longest}`} />
        <Stat icon="star" color={t.colors.warning} value={String(data.totalXp)} label={tr.progress.totalXp} />
        <Stat icon="checkmark-done" color={t.colors.success} value={String(data.learned)} label={tr.progress.learnedWords} />
      </View>
      <Text variant="footnote" color="textSecondary" style={{ marginTop: t.space.sm }}>
        {`❄️ ${tr.progress.freezes(data.streak.freezes)}`}
      </Text>

      {/* Isı haritası */}
      <SectionHeader title={tr.progress.activity} />
      <Card>
        <View
          accessible
          accessibilityLabel={tr.a11y.activeDays(data.heat.flat().filter((c) => c.xp > 0).length)}
          style={{ flexDirection: 'row', gap: 3, alignSelf: 'center' }}
        >
          <View style={{ gap: 3, marginRight: 4 }}>
            {tr.progress.weekdays.map((d, i) => (
              <Text key={d} variant="caption" color="textMuted" style={{ height: CELL, fontSize: 9, lineHeight: CELL, opacity: i % 2 === 0 ? 1 : 0 }}>
                {d}
              </Text>
            ))}
          </View>
          {data.heat.map((col, ci) => (
            <View key={ci} style={{ gap: 3 }}>
              {col.map((cell) => (
                <View
                  key={cell.date}
                  style={{
                    width: CELL,
                    height: CELL,
                    borderRadius: 3,
                    backgroundColor: cell.future ? 'transparent' : t.colors.heat[cell.level],
                  }}
                />
              ))}
            </View>
          ))}
        </View>
      </Card>

      {/* Haftalık çubuk */}
      <SectionHeader title={tr.progress.weekly} />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: 120 }}>
          {data.week.map((d, i) => (
            <View key={d.date} style={{ alignItems: 'center', flex: 1, gap: 4 }} accessible accessibilityLabel={tr.a11y.heatCell(formatDateTr(d.date), d.xp)}>
              <Text variant="caption" color="textMuted">
                {d.xp || ''}
              </Text>
              <View style={{ width: 18, height: Math.max(4, (d.xp / maxWeek) * 80), borderRadius: 6, backgroundColor: d.date === data.today ? t.colors.accent : t.colors.accentSoft }} />
              <Text variant="caption" color={d.date === data.today ? 'accentText' : 'textSecondary'}>
                {tr.progress.weekdays[i]}
              </Text>
            </View>
          ))}
        </View>
      </Card>

      {/* Seviye */}
      <SectionHeader title={tr.progress.byLevel} />
      <Card style={{ gap: t.space.md }}>
        {data.levels.map((l) => (
          <View key={l.level} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="label">{LEVEL_LABEL[l.level]}</Text>
              <Text variant="footnote" color="textSecondary">{`${l.learned}/${l.total}`}</Text>
            </View>
            <ProgressBar value={l.total ? l.learned / l.total : 0} />
          </View>
        ))}
      </Card>

      {/* Kategori */}
      <SectionHeader title={tr.progress.byCategory} action={{ label: tr.tabs.learn, onPress: () => router.push('/learn') }} />
      <Card style={{ gap: t.space.md }}>
        {data.categories.slice(0, 5).map((c) => (
          <View key={c.category.id} style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text variant="label">{c.category.nameTr}</Text>
              <Text variant="footnote" color="textSecondary">{`${c.learned}/${c.total}`}</Text>
            </View>
            <ProgressBar value={c.learned / c.total} />
          </View>
        ))}
      </Card>

      {/* Zor kelimeler */}
      <SectionHeader title={tr.progress.hardWords} />
      {data.hard.length === 0 ? (
        <Card>
          <Text variant="callout" color="textSecondary">
            {tr.progress.noHardWords}
          </Text>
        </Card>
      ) : (
        <Card padded={false}>
          {data.hard.map((w) => (
            <ListRow key={w.id} title={w.headword} subtitle={w.meaningTr} onPress={() => router.push({ pathname: '/word/[id]', params: { id: w.id } })} />
          ))}
        </Card>
      )}

      {/* Rozetler */}
      <SectionHeader title={tr.progress.badges} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.md }}>
        {data.badges.map(({ def, earnedAt, progress }) => (
          <View
            key={def.id}
            accessible
            accessibilityLabel={`${def.nameTr}, ${def.descriptionTr}, ${earnedAt ? tr.badges.earned : `${tr.badges.locked} %${Math.round(progress * 100)}`}`}
            style={{ width: '30%', flexGrow: 1, alignItems: 'center', gap: 6, padding: t.space.md, borderRadius: t.radius.lg, backgroundColor: t.colors.surface, opacity: earnedAt ? 1 : 0.6 }}
          >
            <View style={{ width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: earnedAt ? t.colors.accentSoft : t.colors.surfaceRaised }}>
              <Ionicons name={(earnedAt ? def.icon : 'lock-closed-outline') as IconName} size={24} color={earnedAt ? t.colors.accentText : t.colors.textMuted} />
            </View>
            <Text variant="caption" align="center" numberOfLines={2}>
              {def.nameTr}
            </Text>
            {!earnedAt && progress > 0 ? <ProgressBar value={progress} height={4} /> : null}
          </View>
        ))}
      </View>
    </Screen>
  );
}

function Stat({ icon, color, value, label }: { icon: IconName; color: string; value: string; label: string }) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, alignItems: 'center', gap: 4, paddingHorizontal: t.space.sm }}>
      <Ionicons name={icon} size={24} color={color} />
      <Text variant="title2">{value}</Text>
      <Text variant="caption" color="textSecondary" align="center" numberOfLines={2}>
        {label}
      </Text>
    </Card>
  );
}
