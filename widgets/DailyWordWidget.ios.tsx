import { Button, HStack, ProgressView, Spacer, Text, VStack } from '@expo/ui/swift-ui';
import {
  buttonStyle,
  containerBackground,
  font,
  foregroundStyle,
  lineLimit,
  minimumScaleFactor,
  padding,
  tint,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { createWidget, type WidgetEnvironment } from 'expo-widgets';
import type { DailyWordProps } from './types';

/**
 * iOS widget'ı (SwiftUI). Kurallar: yalnızca @expo/ui bileşenleri, hook/state/async yok,
 * modül sabitlerine erişim yok; her şey props ile (PLAN 2.2).
 *
 * Boyutlar (PLAN 5.2):
 * - systemSmall: kelime + okunuş; anlam iOS 17+'da "Göster" ile açılır
 * - systemMedium: kelime, okunuş, anlam, örnek, günlük hedef çubuğu
 * - systemLarge: günün 3 kelimesi + günün cümlesi + seri
 * - accessoryRectangular (kilit ekranı): "kelime — anlam" tek satır
 * Varyantlar: kelime / cümle / mini sınav (iOS 17+ butonlu iki şık).
 */
const DailyWordWidget = (props: DailyWordProps, env: WidgetEnvironment) => {
  'widget';
  const p = env.colorScheme === 'dark' ? props.dark : props.light;
  const family = env.widgetFamily ?? 'systemSmall';
  const root = [containerBackground(p.bg, 'widget'), widgetURL(props.url)];
  // 14 karakterden uzun kelimelerde yazı küçülür (PLAN 5.2 kabul kriteri)
  const headSize = props.headword.length > 14 ? (family === 'systemSmall' ? 18 : 22) : family === 'systemSmall' ? 24 : 28;

  if (!props.headword) {
    return (
      <VStack modifiers={root}>
        <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(p.fg)]}>{props.labels.empty}</Text>
      </VStack>
    );
  }

  if (family === 'accessoryRectangular' || family === 'accessoryInline') {
    return (
      <VStack alignment="leading" modifiers={[containerBackground('clear', 'widget'), widgetURL(props.url)]}>
        <Text modifiers={[font({ size: 15, weight: 'semibold' }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.headword}</Text>
        <Text modifiers={[font({ size: 13 }), lineLimit(1), minimumScaleFactor(0.7)]}>{props.meaning}</Text>
      </VStack>
    );
  }

  // --- Mini sınav varyantı (iOS 17+ butonları; onPress dönüşü yeni props olur) ---
  if (props.variant === 'quiz' && props.quizOptions.length === 2 && family !== 'systemLarge') {
    const done = props.answered >= 0;
    const correct = props.answered === props.quizAnswer;
    return (
      <VStack alignment="leading" spacing={6} modifiers={root}>
        <Text modifiers={[font({ size: headSize, weight: 'bold' }), foregroundStyle(p.fg), lineLimit(1), minimumScaleFactor(0.6)]}>
          {props.headword}
        </Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(p.muted), lineLimit(1)]}>{props.quizQuestion}</Text>
        <Spacer />
        {done ? (
          <VStack alignment="leading" spacing={2}>
            <Text modifiers={[font({ size: 14, weight: 'semibold' }), foregroundStyle(correct ? p.success : p.danger)]}>
              {correct ? props.labels.correct : props.labels.wrong}
            </Text>
            <Text modifiers={[font({ size: 13 }), foregroundStyle(p.fg), lineLimit(2)]}>{props.meaning}</Text>
          </VStack>
        ) : (
          <VStack alignment="leading" spacing={6}>
            <Button
              label={props.quizOptions[0]}
              target="quiz-0"
              modifiers={[buttonStyle('borderedProminent'), tint(p.accent)]}
              onPress={() => ({ ...props, answered: 0 })}
            />
            <Button
              label={props.quizOptions[1]}
              target="quiz-1"
              modifiers={[buttonStyle('borderedProminent'), tint(p.accent)]}
              onPress={() => ({ ...props, answered: 1 })}
            />
          </VStack>
        )}
      </VStack>
    );
  }

  // --- Cümle varyantı ---
  if (props.variant === 'sentence' && props.sentenceEn && family !== 'systemLarge') {
    return (
      <VStack alignment="leading" spacing={6} modifiers={root}>
        <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(p.accent)]}>{props.labels.sentence}</Text>
        <Text modifiers={[font({ size: family === 'systemSmall' ? 15 : 18, weight: 'semibold' }), foregroundStyle(p.fg), lineLimit(4), minimumScaleFactor(0.7)]}>
          {props.sentenceEn}
        </Text>
        <Spacer />
        <Text modifiers={[font({ size: 12 }), foregroundStyle(p.muted), lineLimit(2)]}>{props.sentenceTr}</Text>
      </VStack>
    );
  }

  // --- Büyük: günün 3 kelimesi + cümle + seri ---
  if (family === 'systemLarge' || family === 'systemExtraLarge') {
    return (
      <VStack alignment="leading" spacing={10} modifiers={root}>
        <HStack>
          <Text modifiers={[font({ size: 13, weight: 'semibold' }), foregroundStyle(p.accent)]}>{`🔥 ${props.streak} ${props.labels.streakDays}`}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 12 }), foregroundStyle(p.muted)]}>{`${props.labels.goal} %${props.goalPct}`}</Text>
        </HStack>
        {props.topWords.map((w) => (
          <VStack key={w.headword} alignment="leading" spacing={1}>
            <Text modifiers={[font({ size: 20, weight: 'bold' }), foregroundStyle(p.fg), lineLimit(1), minimumScaleFactor(0.6)]}>{w.headword}</Text>
            <Text modifiers={[font({ size: 14 }), foregroundStyle(p.muted), lineLimit(1)]}>{w.meaning}</Text>
          </VStack>
        ))}
        <Spacer />
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(p.accent)]}>{props.labels.sentence}</Text>
          <Text modifiers={[font({ size: 15, weight: 'semibold' }), foregroundStyle(p.fg), lineLimit(2)]}>{props.sentenceEn}</Text>
          <Text modifiers={[font({ size: 12 }), foregroundStyle(p.muted), lineLimit(1)]}>{props.sentenceTr}</Text>
        </VStack>
      </VStack>
    );
  }

  // --- Orta: kelime, okunuş, anlam, örnek, günlük hedef ---
  if (family === 'systemMedium') {
    return (
      <VStack alignment="leading" spacing={4} modifiers={root}>
        <HStack>
          <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(p.accent)]}>{props.isNew ? props.labels.newWord : props.labels.review}</Text>
          <Spacer />
          <Text modifiers={[font({ size: 11 }), foregroundStyle(p.muted)]}>{`🔥 ${props.streak}`}</Text>
        </HStack>
        <Text modifiers={[font({ size: headSize, weight: 'bold' }), foregroundStyle(p.fg), lineLimit(1), minimumScaleFactor(0.6)]}>{props.headword}</Text>
        <Text modifiers={[font({ size: 14, weight: 'medium' }), foregroundStyle(p.accent), lineLimit(1)]}>{props.pron}</Text>
        <Text modifiers={[font({ size: 15 }), foregroundStyle(p.fg), lineLimit(1)]}>{props.meaning}</Text>
        <Text modifiers={[font({ size: 12 }), foregroundStyle(p.muted), lineLimit(1)]}>{props.example}</Text>
        <Spacer />
        <ProgressView value={props.goalPct / 100} modifiers={[tint(p.accent)]} />
      </VStack>
    );
  }

  // --- Küçük: kelime + okunuş; anlam "Göster" ile ---
  return (
    <VStack alignment="leading" spacing={4} modifiers={root}>
      <Text modifiers={[font({ size: 11, weight: 'semibold' }), foregroundStyle(p.accent)]}>{props.isNew ? props.labels.newWord : props.labels.review}</Text>
      <Text modifiers={[font({ size: headSize, weight: 'bold' }), foregroundStyle(p.fg), lineLimit(1), minimumScaleFactor(0.6)]}>{props.headword}</Text>
      <Text modifiers={[font({ size: 13, weight: 'medium' }), foregroundStyle(p.accent), lineLimit(1)]}>{props.pron}</Text>
      <Spacer />
      {props.revealed ? (
        <Text modifiers={[font({ size: 14 }), foregroundStyle(p.fg), lineLimit(2), minimumScaleFactor(0.8)]}>{props.meaning}</Text>
      ) : (
        <Button
          label={props.labels.show}
          target="reveal"
          modifiers={[buttonStyle('bordered'), tint(p.accent), padding({ top: 0 })]}
          onPress={() => ({ ...props, revealed: true })}
        />
      )}
    </VStack>
  );
};

export default createWidget<DailyWordProps>('DailyWord', DailyWordWidget);
