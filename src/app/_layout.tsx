import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth, primaryMembership } from '@/lib/auth-context';
import { registerForPushNotificationsAsync } from '@/lib/notifications';

function RootNavigator() {
  const { session, viewer, loadingViewer } = useAuth();

  // Session restore and the first viewer load both happen before we can
  // decide where to route — render nothing (not a flash of the login
  // screen) until both have settled.
  const resolving = session === undefined || (session !== null && (viewer === null ? loadingViewer : false));

  const membership = primaryMembership(viewer);

  useEffect(() => {
    if (viewer) registerForPushNotificationsAsync().catch(() => {});
  }, [viewer?.id]);

  if (resolving) return null;

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!session}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>

      <Stack.Protected guard={!!session && membership?.role === 'teacher'}>
        <Stack.Screen name="(teacher)" />
      </Stack.Protected>

      <Stack.Protected guard={!!session && membership?.role === 'parent'}>
        <Stack.Screen name="(parent)" />
      </Stack.Protected>

      <Stack.Protected guard={!!session && !membership}>
        <Stack.Screen name="no-access" />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
