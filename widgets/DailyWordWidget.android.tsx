import { Column, LinearProgressIndicator, Row, Spacer, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, fillMaxWidth, height, paddingAll } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { DailyWordProps } from './types';

/**
 * Android widget'ı (Jetpack Compose / Glance). Desteklenen bileşen alt kümesi: Box, Button, Column,
 * Row, Spacer, Text, LinearProgressIndicator...; modifier'lar: background, cornerRadius, fill*,
 * height, padding, size, width, wrapContent* (PLAN 8.4: Android tasarımı sade tutulur).
 *
 * Android'de zaman çizelgesi yoktur: kart, uygulama açılışında, bildirim etkileşiminde ve
 * arka plan görevinde updateSnapshot ile değişir. Widget'a dokunmak uygulamayı açar.
 * Boyut: widgetSize (dp) ile küçük (2x2) / orta (4x2) / büyük (4x4) düzen seçilir.
 */
const DailyWordWidget = (props: DailyWordProps, env: WidgetEnvironment) => {
  'widget';
  const p = env.colorScheme === 'dark' ? props.dark : props.light;
  // widgetSize (dp) yeni SDK'larda gelir; yoksa orta boy düzen varsayılır.
  const size = (env as { widgetSize?: { width: number; height: number } }).widgetSize;
  const w = size?.width ?? 250;
  const h = size?.height ?? 110;
  const small = w < 200;
  const large = h >= 250 && !small;
  const headSize = props.headword.length > 14 ? (small ? 17 : 21) : small ? 22 : 26;
  const rootMods = [fillMaxSize(), background(p.bg), cornerRadius(20), paddingAll(14)];

  if (!props.headword) {
    return (
      <Column modifiers={rootMods} verticalArrangement="center">
        <Text color={p.fg} style={{ fontSize: 14, fontWeight: '600' }}>
          {props.labels.empty}
        </Text>
      </Column>
    );
  }

  if (large) {
    return (
      <Column modifiers={rootMods} verticalArrangement={{ spacedBy: 8 }}>
        <Row modifiers={[fillMaxWidth()]} horizontalArrangement="spaceBetween">
          <Text color={p.accent} style={{ fontSize: 13, fontWeight: '600' }}>{`🔥 ${props.streak} ${props.labels.streakDays}`}</Text>
          <Text color={p.muted} style={{ fontSize: 12 }}>{`${props.labels.goal} %${props.goalPct}`}</Text>
        </Row>
        {props.topWords.map((tw) => (
          <Column key={tw.headword}>
            <Text color={p.fg} maxLines={1} style={{ fontSize: 20, fontWeight: '700' }}>
              {tw.headword}
            </Text>
            <Text color={p.muted} maxLines={1} style={{ fontSize: 14 }}>
              {tw.meaning}
            </Text>
          </Column>
        ))}
        <Spacer modifiers={[height(4)]} />
        <Text color={p.accent} style={{ fontSize: 11, fontWeight: '600' }}>
          {props.labels.sentence}
        </Text>
        <Text color={p.fg} maxLines={2} style={{ fontSize: 15, fontWeight: '600' }}>
          {props.sentenceEn}
        </Text>
        <Text color={p.muted} maxLines={1} style={{ fontSize: 12 }}>
          {props.sentenceTr}
        </Text>
      </Column>
    );
  }

  if (props.variant === 'sentence' && props.sentenceEn) {
    return (
      <Column modifiers={rootMods} verticalArrangement={{ spacedBy: 6 }}>
        <Text color={p.accent} style={{ fontSize: 11, fontWeight: '600' }}>
          {props.labels.sentence}
        </Text>
        <Text color={p.fg} maxLines={4} style={{ fontSize: small ? 15 : 18, fontWeight: '600' }}>
          {props.sentenceEn}
        </Text>
        <Text color={p.muted} maxLines={2} style={{ fontSize: 12 }}>
          {props.sentenceTr}
        </Text>
      </Column>
    );
  }

  return (
    <Column modifiers={rootMods} verticalArrangement={{ spacedBy: 3 }}>
      <Text color={p.accent} style={{ fontSize: 11, fontWeight: '600' }}>
        {props.isNew ? props.labels.newWord : props.labels.review}
      </Text>
      <Text color={p.fg} maxLines={1} overflow="ellipsis" style={{ fontSize: headSize, fontWeight: '700' }}>
        {props.headword}
      </Text>
      <Text color={p.accent} maxLines={1} style={{ fontSize: 13, fontWeight: '500' }}>
        {props.pron}
      </Text>
      {/* Android'de etkileşimli "Göster" yok: küçük boyutta da anlam görünür. */}
      <Text color={p.fg} maxLines={small ? 2 : 1} style={{ fontSize: 14 }}>
        {props.variant === 'quiz' ? props.quizQuestion : props.meaning}
      </Text>
      {small ? null : (
        <Text color={p.muted} maxLines={1} style={{ fontSize: 12 }}>
          {props.example}
        </Text>
      )}
      {small ? null : <LinearProgressIndicator progress={props.goalPct / 100} color={p.accent} modifiers={[fillMaxWidth()]} />}
    </Column>
  );
};

export default createWidget<DailyWordProps>('DailyWord', DailyWordWidget);
