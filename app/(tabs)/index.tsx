import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { memo, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { AudioButton } from '../../components/AudioButton';
import { StateBadge } from '../../components/LevelBadge';
import { ProgressRing } from '../../components/ProgressRing';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../components/theme';
import { Card, ErrorState, LoadingState, Pill, SectionHeader, Text } from '../../components/ui';
import { markFirstScreenReady } from '../../features/app/perf';
import { useFocusData } from '../../features/app/useFocusData';
import { useSettings } from '../../features/settings/store';
import { greeting } from '../../lib/core/format';
import { Word, WordProgress } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';
import { displayStreak, goalProgress } from '../../lib/progress';
import { isLearned } from '../../lib/srs';
import { currentWidgetWordId } from '../../widgets/sync';

/**
 * Bugün ekranı (PLAN 5.1): günlük hedef halkası, günün kelimeleri, tekrar, hızlı alıştırma,
 * günün cümlesi ve diyaloğu. Widget ve bildirimlerle aynı günlük paketi gösterir.
 */
export default function TodayScreen() {
  const t = useTheme();
  const router = useRouter();
  const widgetAdded = useSettings((s) => s.widgetAdded);

  const { data, error, loading, reload } = useFocusData((s) => {
    const now = new Date();
    const day = s.learning.today();
    const pack = s.learning.ensureDailyPack(day);
    const newWords = s.content.getWordsByIds(pack.newWordIds);
    const reviewWords = s.content.getWordsByIds(pack.reviewWordIds);
    const progress = s.user.getProgressMap([...pack.newWordIds, ...pack.reviewWordIds]);
    const stat = s.user.getDailyStat(day);
    const targets = s.learning.goalTargets(day);
    const widgetWordId = widgetAdded ? currentWidgetWordId(s, now) : null;
    return {
      now,
      newWords,
      reviewWords,
      progress,
      stat,
      targets,
      goal: goalProgress(stat, targets),
      streak: displayStreak(s.user.getStreak(), day),
      due: s.user.countDue(now),
      sentence: pack.sentenceId ? s.content.getSentence(pack.sentenceId) : undefined,
      dialog: pack.dialogId ? s.content.getDialog(pack.dialogId) : undefined,
      widgetWord: widgetWordId ? s.content.getWord(widgetWordId) : undefined,
    };
  }, [widgetAdded]);

  useEffect(() => {
    if (data) markFirstScreenReady();
  }, [data]);

  if (loading) return <LoadingState />;
  if (error || !data) return <ErrorState onRetry={reload} />;

  const allIds = [...data.newWords, ...data.reviewWords].map((w) => w.id).join(',');
  const openWord = (id: string) => router.push({ pathname: '/word/[id]', params: { id, ids: allIds } });
  const pct = Math.round(data.goal.total * 100);

  return (
    <Screen>
      {/* Başlık + seri */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text variant="title1" accessibilityRole="header">
          {greeting(data.now)}
        </Text>
        <Pill icon="flame" label={tr.today.streakDays(data.streak)} color={t.colors.streak} bg={t.colors.warningSoft} />
      </View>

      {/* Günlük hedef halkası (yeni kelime + tekrar + dakika) */}
      <Card style={{ marginTop: t.space.lg, flexDirection: 'row', alignItems: 'center', gap: t.space.lg }}>
        <ProgressRing value={data.goal.total} accessibilityLabel={tr.a11y.progressRing(pct)}>
          <Text variant="title3">{`%${pct}`}</Text>
        </ProgressRing>
        <View style={{ flex: 1, gap: 6 }}>
          <Text variant="headline">{data.goal.total >= 1 ? tr.today.goalMet : tr.today.goalTitle}</Text>
          <GoalLine icon="sparkles-outline" label={tr.today.newWords} value={`${Math.min(data.stat.newWords, data.targets.newWords)}/${data.targets.newWords}`} />
          <GoalLine icon="repeat" label={tr.today.reviews} value={`${Math.min(data.stat.reviews, data.targets.reviews)}/${data.targets.reviews}`} />
          <GoalLine icon="time-outline" label={tr.today.minutes} value={`${data.stat.minutes}/${data.targets.minutes}`} />
        </View>
      </Card>

      {/* Widget'tan derin bağlantı çalışmazsa yedek: widget'taki kelime (PLAN 8.4) */}
      {data.widgetWord ? (
        <Card style={{ marginTop: t.space.md }} onPress={() => openWord(data.widgetWord!.id)} accessibilityLabel={`${tr.today.widgetWordTitle}: ${data.widgetWord.headword}`}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
            <Ionicons name="apps-outline" size={22} color={t.colors.accentText} />
            <View style={{ flex: 1 }}>
              <Text variant="caption" color="textMuted">
                {tr.today.widgetWordTitle}
              </Text>
              <Text variant="headline">{`${data.widgetWord.headword} — ${data.widgetWord.meaningTr}`}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} />
          </View>
        </Card>
      ) : null}

      {/* Tekrar + hızlı alıştırma */}
      <View style={{ flexDirection: 'row', gap: t.space.md, marginTop: t.space.md }}>
        <ActionTile
          icon="layers-outline"
          title={data.due > 0 ? tr.today.reviewCta : tr.review.title}
          subtitle={data.due > 0 ? tr.today.reviewDue(data.due) : tr.today.noReview}
          highlight={data.due > 0}
          onPress={() => router.push('/review/session')}
        />
        <ActionTile icon="flash-outline" title={tr.today.quickPractice} subtitle={tr.today.quickPracticeDesc} onPress={() => router.push({ pathname: '/game/[type]', params: { type: 'quick' } })} />
      </View>

      {/* Günün kelimeleri */}
      <SectionHeader title={tr.today.wordsOfDay} />
      {data.newWords.length + data.reviewWords.length === 0 ? (
        <Card>
          <Text variant="body" color="textSecondary">
            {tr.today.emptyWords}
          </Text>
        </Card>
      ) : (
        <Card padded={false}>
          {[...data.newWords, ...data.reviewWords].map((w, i) => (
            <WordRow key={w.id} word={w} progress={data.progress.get(w.id)} divider={i > 0} onPress={() => openWord(w.id)} />
          ))}
        </Card>
      )}

      {/* Günün cümlesi */}
      {data.sentence ? (
        <>
          <SectionHeader title={tr.today.sentenceOfDay} />
          <SentenceCard en={data.sentence.textEn} trText={data.sentence.textTr} pron={data.sentence.trPronunciation} audioPath={data.sentence.audio} />
        </>
      ) : null}

      {/* Günün diyaloğu */}
      {data.dialog ? (
        <>
          <SectionHeader title={tr.today.dialogOfDay} />
          <Card onPress={() => router.push({ pathname: '/dialog/[id]', params: { id: data.dialog!.id } })} accessibilityLabel={`${tr.today.dialogOfDay}: ${data.dialog.titleTr}`}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.space.md }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="chatbubbles-outline" size={24} color={t.colors.accentText} />
              </View>
              <View style={{ flex: 1 }}>
                <Text variant="headline">{data.dialog.titleTr}</Text>
                <Text variant="footnote" color="textSecondary">
                  {`${tr.common.seconds(data.dialog.durationSec)} · ${data.dialog.scene}`}
                </Text>
              </View>
              <Ionicons name="play-circle" size={36} color={t.colors.accent} />
            </View>
          </Card>
        </>
      ) : null}
    </Screen>
  );
}

function GoalLine({ icon, label, value }: { icon: keyof typeof Ionicons.glyphMap; label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Ionicons name={icon} size={16} color={t.colors.textSecondary} />
      <Text variant="footnote" color="textSecondary" style={{ flex: 1 }}>
        {label}
      </Text>
      <Text variant="label">{value}</Text>
    </View>
  );
}

function ActionTile({
  icon,
  title,
  subtitle,
  onPress,
  highlight,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
  highlight?: boolean;
}) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, minHeight: 112 }} tone={highlight ? 'accent' : 'default'} onPress={onPress} accessibilityLabel={`${title}, ${subtitle}`}>
      <Ionicons name={icon} size={26} color={t.colors.accentText} />
      <Text variant="headline" style={{ marginTop: t.space.sm }}>
        {title}
      </Text>
      <Text variant="footnote" color="textSecondary">
        {subtitle}
      </Text>
    </Card>
  );
}

const WordRow = memo(function WordRow({ word, progress, divider, onPress }: { word: Word; progress?: WordProgress; divider: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${word.headword}, ${word.trPronunciation}, ${word.meaningTr}`}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: 64,
        paddingHorizontal: t.space.lg,
        paddingVertical: t.space.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.space.md,
        borderTopWidth: divider ? 0.5 : 0,
        borderTopColor: t.colors.border,
        backgroundColor: pressed ? t.colors.surfaceRaised : 'transparent',
      })}
    >
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: t.space.sm, flexWrap: 'wrap' }}>
          <Text variant="title3">{word.headword}</Text>
          <Text variant="callout" color="accentText">
            {word.trPronunciation}
          </Text>
        </View>
        <Text variant="callout" color="textSecondary" numberOfLines={1}>
          {word.meaningTr}
        </Text>
      </View>
      <StateBadge state={progress?.state ?? null} learned={progress ? isLearned(progress) : false} />
      <Ionicons name="chevron-forward" size={18} color={t.colors.textMuted} />
    </Pressable>
  );
});

function SentenceCard({ en, trText, pron, audioPath }: { en: string; trText: string; pron: string; audioPath: string | null }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <View style={{ flexDirection: 'row', gap: t.space.md, alignItems: 'flex-start' }}>
        <Pressable style={{ flex: 1, minHeight: 48 }} accessibilityRole="button" accessibilityLabel={`${en}. ${open ? trText : tr.today.tapToReveal}`} onPress={() => setOpen((o) => !o)}>
          <Text variant="title3">{en}</Text>
          {open ? (
            <>
              <Text variant="callout" color="accentText" style={{ marginTop: 6 }}>
                {pron}
              </Text>
              <Text variant="body" color="textSecondary" style={{ marginTop: 4 }}>
                {trText}
              </Text>
            </>
          ) : (
            <Text variant="footnote" color="textMuted" style={{ marginTop: 6 }}>
              {tr.today.tapToReveal}
            </Text>
          )}
        </Pressable>
        <AudioButton path={audioPath} text={en} accent="us" accessibilityLabel={tr.a11y.playSentence} />
      </View>
    </Card>
  );
}

