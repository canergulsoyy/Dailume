import { memo, useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { servicesSync } from '../features/app/services';
import * as audio from '../lib/audio';
import { relativeFuture } from '../lib/core/format';
import { Word } from '../lib/core/types';
import { tr } from '../lib/i18n/tr';
import { isLearned } from '../lib/srs';
import { AudioButton } from './AudioButton';
import { LevelBadge, StateBadge } from './LevelBadge';
import { useTheme } from './theme';
import { Card, IconButton, Text } from './ui';

/**
 * Detaylı kelime kartı içeriği (PLAN 5.4), yukarıdan aşağı:
 * 1) kelime, tür, CEFR, favori  2) Türkçe okunuş (büyük), IPA, ABD/İngiltere sesi, 0.75x
 * 3) Türkçe anlam(lar) + İngilizce tanım  4) 2–3 örnek (dokununca çeviri; kelime vurgulu)
 * 5) kullanım notu  6) SRS durumu (eylem butonları ekranın alt kısmında, başparmak bölgesinde)
 * Tamamen çevrimdışı çalışır.
 */

export interface Example {
  key: string;
  en: string;
  tr: string;
  audio: string | null;
}

export function collectExamples(word: Word): Example[] {
  const s = servicesSync();
  const fromSenses = s.content.getSenses(word.id).map((x) => ({ key: x.id, en: x.exampleEn, tr: x.exampleTr, audio: null }));
  const seen = new Set(fromSenses.map((e) => e.en));
  const fromSentences = s.content
    .getSentencesForWord(word.id)
    .filter((x) => !seen.has(x.textEn))
    .map((x) => ({ key: x.id, en: x.textEn, tr: x.textTr, audio: x.audio }));
  return [...fromSenses, ...fromSentences].slice(0, 3);
}

/** Cümlede kelimeyi (ve basit çekimlerini) vurgular. */
export function HighlightedSentence({ text, headword }: { text: string; headword: string }) {
  const t = useTheme();
  const parts = useMemo(() => {
    const esc = headword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return text.split(new RegExp(`(\\b${esc}(?:s|es|ed|d|ing)?\\b)`, 'i'));
  }, [text, headword]);
  return (
    <Text variant="body">
      {parts.map((p, i) =>
        i % 2 === 1 ? (
          <Text key={i} variant="body" weight="700" style={{ color: t.colors.accentText }}>
            {p}
          </Text>
        ) : (
          p
        ),
      )}
    </Text>
  );
}

const ExampleRow = memo(function ExampleRow({ ex, headword, accent }: { ex: Example; headword: string; accent: audio.Accent }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flexDirection: 'row', gap: t.space.md, alignItems: 'flex-start', paddingVertical: t.space.sm }}>
      <Pressable
        style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}
        accessibilityRole="button"
        accessibilityLabel={`${ex.en}. ${open ? ex.tr : tr.word.showTranslation}`}
        onPress={() => setOpen((o) => !o)}
      >
        <HighlightedSentence text={ex.en} headword={headword} />
        <Text variant="callout" color={open ? 'textSecondary' : 'textMuted'} style={{ marginTop: 2 }}>
          {open ? ex.tr : tr.today.tapToReveal}
        </Text>
      </Pressable>
      <AudioButton path={ex.audio} text={ex.en} accent={accent} accessibilityLabel={tr.a11y.playSentence} size="sm" />
    </View>
  );
});

export function WordDetail({ word, compact = false, refreshKey = 0 }: { word: Word; compact?: boolean; refreshKey?: number }) {
  const t = useTheme();
  const s = servicesSync();
  const [fav, setFav] = useState(() => s.user.isFavorite(word.id));
  const examples = useMemo(() => collectExamples(word), [word]);
  const meanings = useMemo(() => {
    const senses = s.content.getSenses(word.id).map((x) => x.meaningTr);
    return [...new Set([...word.meaningTr.split(';').map((m) => m.trim()), ...senses])].slice(0, 3);
  }, [s, word]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const progress = useMemo(() => s.user.getProgress(word.id), [s, word.id, refreshKey]);
  const now = new Date();

  useEffect(() => {
    // İlk dokunuşta 300 ms hedefi için sesleri önceden yükle
    audio.preloadPaths([word.audioUs, word.audioUk]);
  }, [word]);

  const onAudio = () => s.learning.audioPlayed(word.id);

  return (
    <View style={{ gap: t.space.lg }}>
      {/* 1 */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: t.space.xs }}>
          <Text variant={compact ? 'title1' : 'display'} accessibilityRole="header" adjustsFontSizeToFit numberOfLines={2}>
            {word.headword}
          </Text>
          <View style={{ flexDirection: 'row', gap: t.space.sm, alignItems: 'center', flexWrap: 'wrap' }}>
            <Text variant="callout" color="textSecondary">
              {tr.pos[word.pos]}
            </Text>
            <LevelBadge level={word.level} />
            <StateBadge state={progress?.state ?? null} learned={progress ? isLearned(progress) : false} />
          </View>
        </View>
        <IconButton
          icon={fav ? 'heart' : 'heart-outline'}
          label={fav ? tr.word.unfavorite : tr.word.favorite}
          active={fav}
          color={fav ? t.colors.danger : undefined}
          onPress={() => setFav(s.user.toggleFavorite(word.id))}
        />
      </View>

      {/* 2 */}
      <Card>
        <Text variant="caption" color="textMuted">
          {tr.word.pronunciation} · {tr.common.approx}
        </Text>
        <Text variant="title1" color="accentText" style={{ marginTop: 2 }} accessibilityLabel={`${tr.word.pronunciation}: ${word.trPronunciation}`}>
          {word.trPronunciation}
        </Text>
        <Text variant="footnote" color="textSecondary" style={{ marginTop: 2 }}>
          {`${tr.word.us} /${word.ipaUs}/   ${tr.word.uk} /${word.ipaUk}/`}
        </Text>
        <View style={{ flexDirection: 'row', gap: t.space.sm, marginTop: t.space.md, flexWrap: 'wrap' }}>
          <AudioButton path={word.audioUs} text={word.headword} accent="us" label={tr.word.us} accessibilityLabel={tr.a11y.playUs(word.headword)} onPlayed={onAudio} variant="solid" />
          <AudioButton path={word.audioUk} text={word.headword} accent="uk" label={tr.word.uk} accessibilityLabel={tr.a11y.playUk(word.headword)} onPlayed={onAudio} />
          <AudioButton path={word.audioUs} text={word.headword} accent="us" rate={0.75} label={`${tr.word.slow} 0.75x`} accessibilityLabel={tr.a11y.playSlow} onPlayed={onAudio} />
        </View>
      </Card>

      {/* 3 */}
      <View>
        <Text variant="caption" color="textMuted">
          {tr.word.meaning.toUpperCase()}
        </Text>
        {meanings.map((m, i) => (
          <Text key={m} variant={i === 0 ? 'title2' : 'headline'} style={{ marginTop: 4 }}>
            {meanings.length > 1 ? `${i + 1}. ${m}` : m}
          </Text>
        ))}
        <Text variant="callout" color="textSecondary" style={{ marginTop: 4 }}>
          {word.meaningEn}
        </Text>
      </View>

      {/* 4 */}
      {examples.length > 0 ? (
        <View>
          <Text variant="caption" color="textMuted">
            {tr.word.examples.toUpperCase()}
          </Text>
          {examples.map((ex) => (
            <ExampleRow key={ex.key} ex={ex} headword={word.headword} accent="us" />
          ))}
        </View>
      ) : null}

      {/* 5 */}
      {word.notesTr ? (
        <Card tone="accent">
          <Text variant="label" color="accentText">
            {tr.word.usage}
          </Text>
          <Text variant="callout" style={{ marginTop: 4 }}>
            {word.notesTr}
          </Text>
        </Card>
      ) : null}

      {/* 6 */}
      {!compact ? (
        <Text variant="footnote" color="textSecondary">
          {progress?.due && progress.reps > 0 ? tr.word.nextReview(relativeFuture(new Date(progress.due), now)) : tr.word.notStarted}
        </Text>
      ) : null}
      <Text variant="caption" color="textMuted">
        {tr.word.approxNote}
      </Text>
    </View>
  );
}
