import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { supabase } from '@/lib/supabase';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Asks for permission, gets this device's Expo push token, and saves it
 * against the signed-in user so the notify-push Edge Function can find
 * it later. Safe to call every time the app opens — the unique
 * constraint on (user_id, expo_push_token) makes this an upsert.
 *
 * Push notifications need a real device and a development build (not
 * Expo Go on Android, from SDK 53 onward) — this quietly does nothing
 * on an unsupported environment rather than erroring the app.
 */
export async function registerForPushNotificationsAsync(): Promise<void> {
  if (!Device.isDevice) return;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('default', {
      name: 'default',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const existing = await Notifications.getPermissionsAsync();
  let status = existing.status;
  if (status !== 'granted') {
    const requested = await Notifications.requestPermissionsAsync();
    status = requested.status;
  }
  if (status !== 'granted') return;

  const projectId =
    Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return; // Not yet configured with `eas init` — nothing to register against.

  const { data: user } = await supabase.auth.getUser();
  if (!user.user) return;

  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });

  await supabase
    .from('device_push_tokens')
    .upsert(
      { user_id: user.user.id, expo_push_token: data, platform: Platform.OS },
      { onConflict: 'user_id,expo_push_token' },
    );
}
