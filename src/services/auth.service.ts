import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AdminSession } from '../types/pms';
import { ApiEnvironment, DEFAULT_API_ENV } from '../config/env';

const SESSION_KEY = 'directstay_mobile_secure_session_v2';
const ENV_KEY = 'directstay_mobile_api_env_v2';

async function secureSet(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(key, value);
    return;
  }
  await SecureStore.setItemAsync(key, value, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

async function secureGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    return AsyncStorage.getItem(key);
  }
  return SecureStore.getItemAsync(key);
}

async function secureDelete(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(key);
    return;
  }
  await SecureStore.deleteItemAsync(key);
}

export const authStorageService = {
  async saveSession(session: AdminSession): Promise<void> {
    await secureSet(SESSION_KEY, JSON.stringify(session));
  },
  async loadSession(): Promise<AdminSession | null> {
    try {
      const raw = await secureGet(SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AdminSession;
      if (!parsed?.token || !parsed?.hotelId) return null;
      return parsed;
    } catch {
      return null;
    }
  },
  async clearSession(): Promise<void> {
    await secureDelete(SESSION_KEY);
  },
  async saveApiEnv(env: ApiEnvironment): Promise<void> {
    await AsyncStorage.setItem(ENV_KEY, env);
  },
  async loadApiEnv(): Promise<ApiEnvironment> {
    try {
      const saved = await AsyncStorage.getItem(ENV_KEY);
      if (saved === 'staging' || saved === 'production') return saved;
    } catch {
      // ignore
    }
    return DEFAULT_API_ENV;
  },
};
