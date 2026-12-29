import { Tabs } from 'expo-router';

// Доод цэсийг дэлгэц бүр өөрөө (Screen → BottomNav) зурдаг: дотоод хуудсууд дээр ч ижил харагдана.
export default function TabsLayout() {
  return (
    <Tabs tabBar={() => null} screenOptions={{ headerShown: false }}>
      {['index', 'find', 'chats', 'pets', 'more'].map((name) => <Tabs.Screen key={name} name={name} />)}
    </Tabs>
  );
}
