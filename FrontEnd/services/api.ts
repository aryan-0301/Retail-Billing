import axios from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getToken, clearToken } from '../utils/auth';
import { decodeToken } from '../utils/tokenUtils';
import { router } from 'expo-router';

// 🧩 Resolve API Base URL
const envBase = (process.env.EXPO_PUBLIC_API_BASE_URL || '').trim();
const configBase = Constants.expoConfig?.extra?.apiBaseUrl as unknown;

function getDefaultBaseUrl(port: number = 9090) {
  // Check if running in development mode
  const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
    process.env.NODE_ENV === 'development' ||
    __DEV__;

  // Development defaults with platform detection
  if (isDev) {
    if (Platform.OS === 'android') {
      // Android emulator: use 10.0.2.2
      // Physical device: get IP from Expo debuggerHost
      const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
      if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:${port}`;
      }
      return `http://192.168.1.7:${port}`; // Physical device IP
    } else if (Platform.OS === 'ios') {
      // iOS simulator uses localhost, physical device needs IP
      const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
      if (debuggerHost) {
        const ip = debuggerHost.split(':')[0];
        return `http://${ip}:${port}`;
      }
      return `http://localhost:${port}`; // iOS simulator default
    } else {
      // Web platform
      return `http://localhost:${port}`;
    }
  }

  // Production default
  return 'https://api.retailbilling.ltd';
}

function getWalletBaseUrl(): string {
  const envWallet = (process.env.EXPO_PUBLIC_WALLET_API_BASE_URL || '').trim();
  console.log('[Wallet ENV]', envWallet);
  if (envWallet) return envWallet;  // ← use env if set

  const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
    process.env.NODE_ENV === 'development' ||
    __DEV__;

  if (isDev) {
    return getDefaultBaseUrl(8082);
  }

  return 'https://wallet.retailbilling.ltd';
}

function resolveBaseUrl(): string {
  if (envBase) {
    // If env var is set, use it but handle platform-specific cases
    const url = envBase.trim();

    // If it's localhost and we're on Android/iOS, replace with appropriate address
    const isDev = process.env.EXPO_PUBLIC_ENV === 'development' ||
      process.env.NODE_ENV === 'development' ||
      __DEV__;

    if (isDev && url.includes('localhost')) {
      if (Platform.OS === 'android') {
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return url.replace('localhost', ip);
        }
        return url.replace('localhost', '10.0.2.2');
      } else if (Platform.OS === 'ios') {
        const debuggerHost = Constants.manifest?.debuggerHost || Constants.expoConfig?.hostUri;
        if (debuggerHost) {
          const ip = debuggerHost.split(':')[0];
          return url.replace('localhost', ip);
        }
      }
    }
    return url;
  }

  if (typeof configBase === 'string' && configBase.trim()) {
    const url = configBase.trim();
    if (Platform.OS === 'web' && url.includes('10.0.2.2')) {
      return 'https://api.retailbilling.ltd';
    }
    return url;
  }

  if (configBase && typeof configBase === 'object') {
    const platformUrl = (configBase as any)[Platform.OS] || (configBase as any).default;
    if (typeof platformUrl === 'string' && platformUrl.trim()) return platformUrl.trim();
  }

  return getDefaultBaseUrl();
}

const baseURL = resolveBaseUrl();
const walletBaseURL = getWalletBaseUrl();
console.log('API base URL =>', baseURL);
console.log('Wallet API base URL =>', walletBaseURL);

// 🧠 Create axios instance for main backend (port 9090)
const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// 💰 Create axios instance for wallet service (port 8082)
const walletApi = axios.create({
  baseURL: walletBaseURL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// 🛡️ Shared interceptor setup function
let isLoggingOut = false; // Flag to prevent concurrent logout redirects

const setupInterceptors = (axiosInstance: typeof api, serviceName: string) => {
  axiosInstance.interceptors.request.use(
    async (config) => {
      try {
        const token = await getToken();
        if (token) {
          config.headers = config.headers ?? {};
          const cleanToken = token.startsWith('Bearer ') ? token.substring(7) : token;
          config.headers.Authorization = `Bearer ${cleanToken}`;

          if (serviceName === 'WalletAPI') {
            try {
              const decoded = decodeToken(cleanToken);
              if (decoded) {
                console.log(`🔐 [${serviceName} Interceptor] Token for user ${decoded.userId}`);
              }
            } catch (e) { }
          }
        } else {
          console.warn(`⚠️ [${serviceName} Interceptor] No JWT token found for ${config.url}`);
        }
      } catch (err) {
        console.error(`❌ [${serviceName} Interceptor] Error reading token:`, err);
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  axiosInstance.interceptors.response.use(
    (response) => {
      return response;
    },
    async (error) => {
      const status = error.response?.status || error.status;

      if (status === 401) {
        if (!isLoggingOut) {
          isLoggingOut = true;
          console.warn('🔒 [Interceptor] 401 Unauthorized detected. Starting clean logout...');

          await clearToken();

          // Small delay to ensure storage is cleared before redirect
          setTimeout(() => {
            router.replace('/Authentication/LogIn');
            isLoggingOut = false;
          }, 500);
        }
        return Promise.reject(new Error("Session expired. Please login again."));
      }

      return Promise.reject(error);
    }
  );
};

// Setup interceptors for both API instances
setupInterceptors(api, 'API');
setupInterceptors(walletApi, 'WalletAPI');

export { walletApi };
export default api;

