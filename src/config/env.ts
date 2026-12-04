import Constants from 'expo-constants';
import { Platform } from 'react-native';

export type ApiEnvironment = 'staging' | 'production';

const extra = (Constants.expoConfig?.extra || {}) as Record<string, string | undefined>;

export const API_ENVIRONMENTS: Record<ApiEnvironment, { label: string; baseUrl: string }> = {
  staging: {
    label: 'Local / Staging Backend',
    baseUrl:
      process.env.EXPO_PUBLIC_STAGING_API_URL ||
      extra.stagingApiUrl ||
      (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000'),
  },
  production: {
    label: 'DirectStay Production (V1)',
    baseUrl:
      process.env.EXPO_PUBLIC_PRODUCTION_API_URL ||
      extra.productionApiUrl ||
      'https://directstay.online',
  },
};

export const DEFAULT_API_ENV: ApiEnvironment =
  (process.env.EXPO_PUBLIC_API_ENV as ApiEnvironment) ||
  (extra.apiEnv as ApiEnvironment) ||
  'staging';

export function getApiBaseUrl(env: ApiEnvironment = DEFAULT_API_ENV): string {
  return API_ENVIRONMENTS[env]?.baseUrl || API_ENVIRONMENTS.staging.baseUrl;
}
