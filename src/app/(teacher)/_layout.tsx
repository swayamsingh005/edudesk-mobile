import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { colors } from '@/lib/ui';

function Icon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.5 }}>{label}</Text>
  );
}

export default function TeacherLayout() {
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
        options={{ title: 'Classes', tabBarIcon: ({ focused }) => <Icon label="📚" focused={focused} /> }}
      />
      <Tabs.Screen
        name="attendance"
        options={{ title: 'Attendance', tabBarIcon: ({ focused }) => <Icon label="📝" focused={focused} /> }}
      />
      <Tabs.Screen
        name="marks"
        options={{ title: 'Marks', tabBarIcon: ({ focused }) => <Icon label="🎯" focused={focused} /> }}
      />
      <Tabs.Screen
        name="profile"
        options={{ title: 'Profile', tabBarIcon: ({ focused }) => <Icon label="👤" focused={focused} /> }}
      />
    </Tabs>
  );
}
