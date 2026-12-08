import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '@/lib/ui';

function Icon({ label, focused }: { label: string; focused: boolean }) {
  return <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.5 }}>{label}</Text>;
}

export default function ParentLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.navy,
        tabBarInactiveTintColor: colors.faint,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: 'My children', tabBarIcon: ({ focused }) => <Icon label="🏠" focused={focused} /> }}
      />
      <Tabs.Screen
        name="notices"
        options={{ title: 'Notices', tabBarIcon: ({ focused }) => <Icon label="📣" focused={focused} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ focused }) => <Icon label="👤" focused={focused} /> }}
      />
      <Tabs.Screen name="child/[studentId]" options={{ href: null }} />
    </Tabs>
  );
}
