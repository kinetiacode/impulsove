import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';

/** JSON sobre AsyncStorage con fallos silenciosos: el almacenamiento nunca debe tumbar la app. */
export async function readJson<T>(key: string, fallback: T): Promise<T> {
  try {
    const raw = await AsyncStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Sin espacio o almacenamiento no disponible: se conserva en memoria.
  }
}

export const STORAGE_KEYS = {
  preferences: 'impulsove:preferences:v1',
  favorites: 'impulsove:favorites:v1',
  deviceId: 'impulsove:device-id',
  queryCache: 'impulsove:query-cache:v1',
} as const;

let deviceIdPromise: Promise<string> | null = null;

/** Identificador anónimo y estable del dispositivo (para push sin cuenta). */
export function getDeviceId(): Promise<string> {
  deviceIdPromise ??= (async () => {
    const existing = await AsyncStorage.getItem(STORAGE_KEYS.deviceId).catch(() => null);
    if (existing) return existing;
    const id = Crypto.randomUUID();
    await AsyncStorage.setItem(STORAGE_KEYS.deviceId, id).catch(() => undefined);
    return id;
  })();
  return deviceIdPromise;
}
