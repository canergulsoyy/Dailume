import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useTheme } from '../../components/theme';
import { tr } from '../../lib/i18n/tr';

/**
 * Alt sekme çubuğu: 5 hedef (PLAN 3.1). Bugün en solda — kullanıcı her gün ilk buraya gelir;
 * sekme çubuğu başparmak bölgesinde, ikon + metin birlikte (yalnız ikon değil).
 */
export default function TabsLayout() {
  const t = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.colors.accentText,
        tabBarInactiveTintColor: t.colors.textMuted,
        tabBarStyle: { backgroundColor: t.colors.surface, borderTopColor: t.colors.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        tabBarAllowFontScaling: false,
        animation: t.reduceMotion ? 'none' : 'shift',
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr.tabs.today, tabBarIcon: (p) => <TabIcon {...p} name="sunny-outline" active="sunny" /> }} />
      <Tabs.Screen name="learn" options={{ title: tr.tabs.learn, tabBarIcon: (p) => <TabIcon {...p} name="grid-outline" active="grid" /> }} />
      <Tabs.Screen name="practice" options={{ title: tr.tabs.practice, tabBarIcon: (p) => <TabIcon {...p} name="game-controller-outline" active="game-controller" /> }} />
      <Tabs.Screen name="dialogs" options={{ title: tr.tabs.dialogs, tabBarIcon: (p) => <TabIcon {...p} name="chatbubbles-outline" active="chatbubbles" /> }} />
      <Tabs.Screen name="profile" options={{ title: tr.tabs.profile, tabBarIcon: (p) => <TabIcon {...p} name="person-circle-outline" active="person-circle" /> }} />
    </Tabs>
  );
}

function TabIcon({
  name,
  active,
  color,
  focused,
  size,
}: {
  name: keyof typeof Ionicons.glyphMap;
  active: keyof typeof Ionicons.glyphMap;
  color: ColorValue;
  focused: boolean;
  size: number;
}) {
  return <Ionicons name={focused ? active : name} size={size} color={color as string} />;
}
