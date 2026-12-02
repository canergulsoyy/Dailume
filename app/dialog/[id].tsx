import { Ionicons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { memo, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BottomSheet } from '../../components/BottomSheet';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../components/theme';
import { Button, Card, Chip, EmptyState, haptic, Segmented, Text } from '../../components/ui';
import { WordDetail } from '../../components/WordDetail';
import { servicesSync } from '../../features/app/services';
import { announce } from '../../features/badges/toast';
import { useDialogPlayer } from '../../features/dialogs/useDialogPlayer';
import { Rate } from '../../lib/audio';
import { DialogLine, Word } from '../../lib/core/types';
import { tr } from '../../lib/i18n/tr';

type ViewMode = 'both' | 'en' | 'listen';

/**
 * Diyalog oynatıcı (PLAN 5.5): tamamını / satır satır dinle, çalınan satır vurgulu, 0.75x / 1x;
 * görünüm: İngilizce+Türkçe / yalnız İngilizce / yalnız dinle; satır okunuşu göster/gizle;
 * satırdaki kelimeye dokununca kelime kartı alt sayfada açılır; sonunda 3 soruluk anlama testi.
 */
export default function DialogScreen() {
  const t = useTheme();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = servicesSync();
  const dialog = useMemo(() => s.content.getDialog(id), [s, id]);
  const lines = useMemo(() => s.content.getDialogLines(id), [s, id]);
  const questions = useMemo(() => s.content.getDialogQuestions(id), [s, id]);

  const [mode, setMode] = useState<ViewMode>('both');
  const [showPron, setShowPron] = useState(false);
  const [rate, setRate] = useState<Rate>(1);
  const [sheetWord, setSheetWord] = useState<Word | null>(null);
  const [quiz, setQuiz] = useState<{ index: number; answers: number[] } | null>(null);
  const [done, setDone] = useState(false);
  const player = useDialogPlayer(dialog, lines, rate);

  if (!dialog) return <EmptyState icon="alert-circle-outline" title={tr.dialogs.empty} action={{ label: tr.common.back, onPress: () => router.back() }} />;

  const onWord = (token: string) => {
    const w = s.content.findWordByText(token);
    if (w) {
      haptic.selection();
      setSheetWord(w);
    }
  };

  // --- Dinleme anlama testi ---
  if (quiz) {
    const q = questions[quiz.index];
    if (!q || done) {
      const correct = quiz.answers.filter((a, i) => a === questions[i]?.answerIndex).length;
      return (
        <Screen edges={['bottom']} footer={<Button label={tr.common.done} onPress={() => router.back()} />}>
          <Stack.Screen options={{ headerTitle: dialog.titleTr }} />
          <EmptyState icon="headset-outline" title={tr.dialogs.completed} body={`${correct}/${questions.length}`} />
        </Screen>
      );
    }
    const picked = quiz.answers[quiz.index];
    const answered = picked !== undefined;
    return (
      <Screen
        edges={['bottom']}
        footer={
          answered ? (
            <Button
              label={quiz.index + 1 >= questions.length ? tr.games.finish : tr.common.next}
              onPress={() => {
                if (quiz.index + 1 >= questions.length) {
                  const correct = quiz.answers.filter((a, i) => a === questions[i]?.answerIndex).length;
                  announce(s.learning.completeDialog(dialog.id, correct));
                  setDone(true);
                } else setQuiz({ ...quiz, index: quiz.index + 1 });
              }}
            />
          ) : undefined
        }
      >
        <Stack.Screen options={{ headerTitle: tr.dialogs.quiz }} />
        <Text variant="footnote" color="textSecondary">
          {tr.common.of(quiz.index + 1, questions.length)}
        </Text>
        <Text variant="title2" style={{ marginVertical: t.space.lg }}>
          {q.promptTr}
        </Text>
        <View style={{ gap: t.space.md }}>
          {q.options.map((o, i) => {
            const state = !answered ? 'idle' : i === q.answerIndex ? 'correct' : i === picked ? 'wrong' : 'dim';
            return (
              <Button
                key={o}
                label={o}
                variant={state === 'correct' ? 'success' : state === 'wrong' ? 'danger' : 'ghost'}
                icon={state === 'correct' ? 'checkmark-circle' : state === 'wrong' ? 'close-circle' : undefined}
                disabled={answered && state === 'dim'}
                onPress={() => {
                  if (answered) return;
                  if (i === q.answerIndex) haptic.success();
                  else haptic.error();
                  const answers = [...quiz.answers];
                  answers[quiz.index] = i;
                  setQuiz({ ...quiz, answers });
                }}
                hapticStyle={null}
              />
            );
          })}
        </View>
      </Screen>
    );
  }

  const footer = (
    <View style={{ gap: t.space.sm }}>
      <View style={{ flexDirection: 'row', gap: t.space.md }}>
        <Button
          label={player.playing ? tr.dialogs.pause : tr.dialogs.playAll}
          icon={player.playing ? 'pause' : 'play'}
          style={{ flex: 2 }}
          onPress={player.playing ? player.stop : player.playAll}
        />
        <Button label={tr.dialogs.speed(rate === 1 ? 0.75 : 1)} variant="secondary" style={{ flex: 1 }} onPress={() => setRate(rate === 1 ? 0.75 : 1)} accessibilityLabel={`${tr.common.next}: ${rate === 1 ? '0.75x' : '1x'}`} />
      </View>
      {questions.length > 0 ? (
        <Button label={tr.dialogs.quizStart} variant={player.heardAll ? 'primary' : 'ghost'} icon="help-circle-outline" onPress={() => { player.stop(); setQuiz({ index: 0, answers: [] }); }} />
      ) : null}
    </View>
  );

  return (
    <Screen edges={['bottom']} footer={footer}>
      <Stack.Screen options={{ headerTitle: dialog.titleTr }} />
      <Text variant="callout" color="textSecondary">
        {dialog.scene}
      </Text>
      <View style={{ marginTop: t.space.md }}>
        <Segmented<ViewMode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'both', label: tr.dialogs.modeBoth },
            { value: 'en', label: tr.dialogs.modeEn },
            { value: 'listen', label: tr.dialogs.modeListen },
          ]}
        />
      </View>
      {mode !== 'listen' ? (
        <View style={{ flexDirection: 'row', marginTop: t.space.sm }}>
          <Chip label={showPron ? tr.dialogs.hidePron : tr.dialogs.showPron} selected={showPron} icon="text-outline" onPress={() => setShowPron((p) => !p)} />
        </View>
      ) : null}

      {mode === 'listen' ? (
        <Card style={{ marginTop: t.space.lg, alignItems: 'center', gap: t.space.md, paddingVertical: t.space.xxl }}>
          <Ionicons name={player.playing ? 'volume-high' : 'headset-outline'} size={56} color={t.colors.accentText} />
          <Text variant="callout" color="textSecondary" align="center">
            {tr.dialogs.hiddenText}
          </Text>
          {player.current !== null ? (
            <Text variant="headline">{`${lines[player.current]?.speaker} · ${tr.common.of(player.current + 1, lines.length)}`}</Text>
          ) : null}
        </Card>
      ) : (
        <View style={{ marginTop: t.space.lg, gap: t.space.sm }}>
          {lines.map((l, i) => (
            <LineRow
              key={l.id}
              line={l}
              index={i}
              active={player.current === i}
              showTr={mode === 'both'}
              showPron={showPron}
              alignRight={[...new Set(lines.map((x) => x.speaker))].indexOf(l.speaker) % 2 === 1}
              onPlay={player.playLine}
              onWord={onWord}
            />
          ))}
        </View>
      )}

      <BottomSheet visible={!!sheetWord} onClose={() => setSheetWord(null)} title={sheetWord?.headword}>
        {sheetWord ? <WordDetail word={sheetWord} compact /> : null}
      </BottomSheet>
    </Screen>
  );
}

const LineRow = memo(function LineRow({
  line,
  index,
  active,
  showTr,
  showPron,
  alignRight,
  onPlay,
  onWord,
}: {
  line: DialogLine;
  index: number;
  active: boolean;
  showTr: boolean;
  showPron: boolean;
  alignRight: boolean;
  onPlay: (i: number) => void;
  onWord: (token: string) => void;
}) {
  const t = useTheme();
  const tokens = line.textEn.split(/(\s+)/);
  return (
    <View
      accessibilityLiveRegion={active ? 'polite' : 'none'}
      style={{
        alignSelf: alignRight ? 'flex-end' : 'flex-start',
        maxWidth: '88%',
        borderRadius: t.radius.lg,
        padding: t.space.md,
        backgroundColor: active ? t.colors.accentSoft : t.colors.surface,
        borderWidth: active ? 2 : 0.5,
        borderColor: active ? t.colors.accent : t.colors.border,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: t.space.sm }}>
        <Text variant="caption" color="accentText">
          {line.speaker}
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${tr.dialogs.lineByLine}: ${line.textEn}`}
          onPress={() => onPlay(index)}
          hitSlop={8}
          style={{ width: 48, height: 48, alignItems: 'flex-end', justifyContent: 'center' }}
        >
          <Ionicons name={active ? 'volume-high' : 'play-circle-outline'} size={24} color={t.colors.accentText} />
        </Pressable>
      </View>
      <Text variant="body" style={{ lineHeight: 28 }}>
        {tokens.map((tok, i) =>
          /\s+/.test(tok) ? (
            tok
          ) : (
            <Text key={i} variant="body" onPress={() => onWord(tok)} suppressHighlighting={false}>
              {tok}
            </Text>
          ),
        )}
      </Text>
      {showPron ? (
        <Text variant="callout" color="accentText" style={{ marginTop: 4 }}>
          {line.trPronunciation}
        </Text>
      ) : null}
      {showTr ? (
        <Text variant="callout" color="textSecondary" style={{ marginTop: 4 }}>
          {line.textTr}
        </Text>
      ) : null}
    </View>
  );
});
