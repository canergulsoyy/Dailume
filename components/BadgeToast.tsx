import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBadgeToasts } from '../features/badges/toast';
import { tr } from '../lib/i18n/tr';
import { useTheme } from './theme';
import { haptic, IconName, Text } from './ui';

/** Yeni rozet bildirimi: üstte 3,5 sn görünür, dokununca kapanır. Ekran okuyucuya duyurulur. */
export function BadgeToast() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const badge = useBadgeToasts((s) => s.queue[0]);
  const shift = useBadgeToasts((s) => s.shift);

  useEffect(() => {
    if (!badge) return;
    haptic.success();
    const id = setTimeout(shift, 3500);
    return () => clearTimeout(id);
  }, [badge, shift]);

  if (!badge) return null;
  return (
    <Animated.View
      key={badge.id}
      entering={t.reduceMotion ? undefined : FadeInUp}
      exiting={t.reduceMotion ? undefined : FadeOutUp}
      style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16 }}
      accessibilityLiveRegion="assertive"
    >
      <Pressable
        accessibilityRole="alert"
        accessibilityLabel={`${tr.badges.newBadge(badge.nameTr)}. ${badge.descriptionTr}`}
        onPress={shift}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          padding: 14,
          borderRadius: t.radius.lg,
          backgroundColor: t.colors.surfaceRaised,
          borderWidth: 1,
          borderColor: t.colors.border,
        }}
      >
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: t.colors.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={badge.icon as IconName} size={24} color={t.colors.accentText} />
        </View>
        <View style={{ flex: 1 }}>
          <Text variant="headline">{tr.badges.newBadge(badge.nameTr)}</Text>
          <Text variant="footnote" color="textSecondary">
            {badge.descriptionTr}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}
