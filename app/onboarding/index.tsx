import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, useWindowDimensions, View } from 'react-native';
import { Screen } from '../../components/Screen';
import { useTheme } from '../../components/theme';
import { Button, IconName, Text } from '../../components/ui';
import { tr } from '../../lib/i18n/tr';

const ICONS: IconName[] = ['apps-outline', 'timer-outline', 'bulb-outline'];

/** 1. Karşılama ve değer önerisi (3 ekran). Kaydırma + "Devam" butonu (hareketin alternatifi). */
export default function Welcome() {
  const t = useTheme();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [page, setPage] = useState(0);
  const list = useRef<FlatList>(null);
  const pages = tr.onboarding.welcome;
  const contentWidth = width;

  const next = () => {
    if (page < pages.length - 1) {
      list.current?.scrollToIndex({ index: page + 1, animated: !t.reduceMotion });
      setPage(page + 1);
    } else router.push('/onboarding/goal');
  };

  return (
    <Screen
      scroll={false}
      edges={['top', 'bottom']}
      footer={
        <View style={{ gap: t.space.sm }}>
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: t.space.sm }} accessibilityLabel={tr.common.of(page + 1, pages.length)}>
            {pages.map((_, i) => (
              <View key={i} style={{ width: i === page ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === page ? t.colors.accent : t.colors.border }} />
            ))}
          </View>
          <Button label={page < pages.length - 1 ? tr.common.continue : tr.common.start} onPress={next} />
          {page < pages.length - 1 ? <Button label={tr.common.skip} variant="ghost" onPress={() => router.push('/onboarding/goal')} /> : null}
        </View>
      }
    >
      <FlatList
        ref={list}
        data={pages}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(p) => p.title}
        getItemLayout={(_, i) => ({ length: contentWidth, offset: contentWidth * i, index: i })}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / contentWidth))}
        renderItem={({ item, index }) => (
          <View style={{ width: contentWidth, padding: t.space.xl, justifyContent: 'center', alignItems: 'center', gap: t.space.xl }}>
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={ICONS[index]} size={56} color={t.colors.accentText} />
            </View>
            <Text variant="title1" align="center" accessibilityRole="header">
              {item.title}
            </Text>
            <Text variant="body" color="textSecondary" align="center">
              {item.body}
            </Text>
          </View>
        )}
      />
    </Screen>
  );
}
