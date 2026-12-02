import { ReactNode } from 'react';
import { RefreshControlProps, ScrollView, StyleProp, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from './theme';

/**
 * Ekran kabuğu: güvenli alan + tema arka planı. Uzun listeler için ScrollView yerine
 * ekranlar FlatList kullanır (scroll=false).
 */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
  footer,
  refreshControl,
}: {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  contentStyle?: StyleProp<ViewStyle>;
  /** Başparmak bölgesinde sabit birincil eylem alanı */
  footer?: ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
}) {
  const t = useTheme();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: t.colors.background }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ padding: t.space.lg, paddingBottom: t.space.xxxl }, contentStyle]}
          keyboardShouldPersistTaps="handled"
          refreshControl={refreshControl}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
      )}
      {footer ? (
        <View
          style={{
            paddingHorizontal: t.space.lg,
            paddingTop: t.space.sm,
            paddingBottom: t.space.lg,
            backgroundColor: t.colors.background,
            borderTopWidth: 0.5,
            borderTopColor: t.colors.border,
          }}
        >
          {footer}
        </View>
      ) : null}
    </SafeAreaView>
  );
}
