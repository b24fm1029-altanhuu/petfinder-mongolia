import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../../components/ui';
import type { IconName } from '../../components/icons';
import { color, font } from '../../theme';

const tab = (title: string, icon: IconName) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => (
    <Icon name={icon} size={22} tint={focused ? color.brand : color.muted} />
  ),
});

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: color.page },
        tabBarActiveTintColor: color.brand,
        tabBarInactiveTintColor: color.muted,
        tabBarLabelStyle: { fontFamily: font.semi, fontSize: 12, lineHeight: 17 },
        tabBarStyle: {
          backgroundColor: color.card, borderTopColor: color.line,
          height: 66 + bottom, paddingTop: 3, paddingBottom: bottom + 3,
        },
        tabBarHideOnKeyboard: true,
      }}>
      <Tabs.Screen name="index" options={tab('Хайх', 'search')} />
      <Tabs.Screen name="report" options={tab('Мэдээлэх', 'flag')} />
      <Tabs.Screen name="mine" options={tab('Миний зар', 'list')} />
    </Tabs>
  );
}
