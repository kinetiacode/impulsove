import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { data } from '@/data';
import { getDeviceId } from './storage';

export type PushResult = 'enabled' | 'denied' | 'unsupported' | 'error';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

function projectId(): string | undefined {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? undefined;
}

/**
 * Pide permiso (solo cuando el usuario lo decide) y registra el token anónimo
 * segmentado por ciudades y deportes. Sin cuenta de usuario.
 */
export async function enablePush(cities: string[], sports: string[]): Promise<PushResult> {
  if (Platform.OS === 'web' || !Device.isDevice) return 'unsupported';
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('eventos', {
        name: 'Nuevas carreras y recordatorios',
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: '#FF5A1F',
      });
    }
    const current = await Notifications.getPermissionsAsync();
    const status = current.granted ? current : await Notifications.requestPermissionsAsync();
    if (!status.granted) return 'denied';

    const id = projectId();
    if (!id) return 'unsupported'; // Falta EAS projectId (se configura antes de publicar).
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    await data.registerPushToken({
      deviceId: await getDeviceId(),
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      cities,
      sports,
      enabled: true,
    });
    return 'enabled';
  } catch {
    return 'error';
  }
}

/** Actualiza segmentación o desactiva sin volver a pedir permiso. */
export async function syncPushPreferences(enabled: boolean, cities: string[], sports: string[]): Promise<void> {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  const id = projectId();
  if (!id) return;
  try {
    const perm = await Notifications.getPermissionsAsync();
    if (!perm.granted) return;
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    await data.registerPushToken({
      deviceId: await getDeviceId(),
      token,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      cities,
      sports,
      enabled,
    });
  } catch {
    // Reintentará en el próximo cambio de preferencias.
  }
}
