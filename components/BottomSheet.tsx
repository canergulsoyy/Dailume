import { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tr } from '../lib/i18n/tr';
import { useTheme } from './theme';
import { IconButton, Text } from './ui';

/**
 * Alt sayfa (ör. diyalog satırındaki kelimeye dokununca kelime kartı).
 * Kapatma: arka plana dokunma, kapat butonu, Android geri tuşu (onRequestClose).
 * Hareket tabanlı kapatmaya ek olarak her zaman buton alternatifi vardır (touch-psychology).
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={t.reduceMotion ? 'fade' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tr.common.close}
          onPress={onClose}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.colors.overlay }}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: '85%',
            backgroundColor: t.colors.background,
            borderTopLeftRadius: t.radius.xl,
            borderTopRightRadius: t.radius.xl,
            paddingBottom: insets.bottom + t.space.md,
          }}
        >
          <View style={{ alignItems: 'center', paddingTop: t.space.sm }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: t.colors.border }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: t.space.lg, paddingTop: t.space.xs }}>
            <Text variant="title3" style={{ flex: 1 }} accessibilityRole="header">
              {title ?? ''}
            </Text>
            <IconButton icon="close" label={tr.common.close} onPress={onClose} />
          </View>
          <ScrollView contentContainerStyle={{ padding: t.space.lg, paddingTop: t.space.sm }}>{children}</ScrollView>
        </View>
      </View>
    </Modal>
  );
}
