import { Tabs } from 'expo-router';
import { TabBar } from '@/components/layout/TabBar';
import { useTheme } from '@/theme';

export default function TabsLayout() {
  const theme = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: theme.colors.background },
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorar' }} />
      <Tabs.Screen name="run-clubs" options={{ title: 'Run Clubs' }} />
      <Tabs.Screen name="mapa" options={{ title: 'Mapa' }} />
      <Tabs.Screen name="mis-eventos" options={{ title: 'Mis Eventos' }} />
      <Tabs.Screen name="ajustes" options={{ title: 'Ajustes' }} />
    </Tabs>
  );
}
