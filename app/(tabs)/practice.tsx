import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../components/theme';
import { Card, ErrorState, IconName, LoadingState, SectionHeader, Text } from '../../components/ui';
import { useFocusData } from '../../features/app/useFocusData';
import { GameType } from '../../lib/games';
import { tr } from '../../lib/i18n/tr';

const GAMES: { type: GameType; title: string; desc: string; icon: IconName }[] = [
  { type: 'match', title: tr.games.match, desc: tr.games.matchDesc, icon: 'git-compare-outline' },
  { type: 'gap', title: tr.games.gap, desc: tr.games.gapDesc, icon: 'remove-outline' },
  { type: 'listen', title: tr.games.listen, desc: tr.games.listenDesc, icon: 'ear-outline' },
  { type: 'complete', title: tr.games.complete, desc: tr.games.completeDesc, icon: 'reorder-four-outline' },
  { type: 'quick', title: tr.games.quick, desc: tr.games.quickDesc, icon: 'flash-outline' },
];

/** Alıştır sekmesi: Hatırla (SRS) oturumu + 4 oyun + hızlı alıştırma + zor kelimeler. */
export default function PracticeScreen() {
  const t = useTheme();
  const router = useRouter();
  const { data, error, loading, reload } = useFocusData((s) => ({ due: s.user.countDue(new Date()), hard: s.learning.hardWords().length }));
  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={reload} />;

  return (
    <Screen>
      <Text variant="title1" accessibilityRole="header">
        {tr.practice.title}
      </Text>
      <Card style={{ marginTop: t.space.lg }} tone={data.due > 0 ? 'accent' : 'default'} onPress={() => router.push('/review/session')} accessibilityLabel={`${tr.practice.reviewCard}, ${tr.practice.reviewCardDesc(data.due)}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
          <Ionicons name="layers-outline" size={32} color={t.colors.accentText} />
          <View style={{ flex: 1 }}>
            <Text variant="title3">{tr.practice.reviewCard}</Text>
            <Text variant="callout" color="textSecondary">
              {tr.practice.reviewCardDesc(data.due)}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={t.colors.textMuted} />
        </View>
      </Card>

      <SectionHeader title={tr.practice.games} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.space.md }}>
        {GAMES.map((g) => (
          <Card
            key={g.type}
            style={{ width: '100%', minHeight: 80 }}
            onPress={() => router.push({ pathname: '/game/[type]', params: { type: g.type } })}
            accessibilityLabel={`${g.title}, ${g.desc}`}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name={g.icon} size={24} color={t.colors.accentText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="headline">{g.title}</Text>
                <Text variant="footnote" color="textSecondary">
                  {g.desc}
                </Text>
              </View>
              <Ionicons name="play" size={20} color={t.colors.accentText} />
            </View>
          </Card>
        ))}
      </View>

      {data.hard > 0 ? (
        <>
          <SectionHeader title={tr.practice.hardWords} />
          <Card onPress={() => router.push({ pathname: '/review/session', params: { mode: 'hard' } })} accessibilityLabel={`${tr.practice.hardWords}: ${data.hard}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
              <Ionicons name="alert-circle-outline" size={28} color={t.colors.warning} />
              <Text variant="headline" style={{ flex: 1 }}>
                {tr.common.words(data.hard)}
              </Text>
              <Ionicons name="chevron-forward" size={20} color={t.colors.textMuted} />
            </View>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}
