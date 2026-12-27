import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { getTokens, saveTokens, clearTokens } from '../storage/storage';

/**
 * True when the server actually refused the refresh token, so the session is over. A network error,
 * timeout or server error says nothing about the token: keep it and try again later.
 */
export function isSessionRejected(error: unknown): boolean {
  const status = (error as { response?: { status?: number } })?.response?.status;
  return status !== undefined && status >= 400 && status < 500 && status !== 408 && status !== 429;
}

type AuthListener = () => void;
let authListeners: AuthListener[] = [];

export function onAuthExpired(listener: AuthListener) {
  authListeners.push(listener);
  return () => { authListeners = authListeners.filter(l => l !== listener); };
}

function notifyAuthExpired() {
  authListeners.forEach(l => l());
}

const BASE_URL = process.env.EXPO_PUBLIC_API_URL;
if (!BASE_URL) throw new Error('[API] Missing EXPO_PUBLIC_API_URL in .env');
if (__DEV__) console.log('[API] BASE_URL:', BASE_URL);

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

const excludedPaths = ['/auth/login', '/auth/refresh'];

api.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (!excludedPaths.some((p) => config.url?.includes(p))) {
      const tokens = await getTokens();
      if (tokens?.accessToken) {
        config.headers.Authorization = `Bearer ${tokens.accessToken}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}> = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // A 401 from signing in is the answer (wrong password), not an expired session.
    const isAuthCall = excludedPaths.some((path) => originalRequest.url?.includes(path));

    if (error.response?.status === 401 && !originalRequest._retry && !isAuthCall) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const tokens = await getTokens();
        if (!tokens?.refreshToken) {
          await clearTokens();
          notifyAuthExpired();
          return Promise.reject(error);
        }

        const response = await axios.post(`${BASE_URL}/auth/refresh`, {
          refreshToken: tokens.refreshToken,
        });

        const data = response.data?.data;
        if (!data) throw new Error('Refresh failed');

        await saveTokens(data.token, data.refreshToken);
        processQueue(null, data.token);
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        if (isSessionRejected(refreshError)) {
          await clearTokens();
          notifyAuthExpired();
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    if (error.response?.status === 400) {
      const message = (error.response?.data as any)?.message?.toLowerCase() || '';
      if (message.includes('suspended')) {
        await clearTokens();
        notifyAuthExpired();
      }
    }

    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (res) => {
    if (__DEV__) console.log(`[API] ${res.config?.method?.toUpperCase()} ${res.config?.url} → ${res.status}`);
    return res;
  },
  (err) => {
    if (__DEV__) console.log(`[API] ${err.config?.method?.toUpperCase()} ${err.config?.url} → ${err.response?.status || err.code || err.message}`, err.response?.data || '');
    return Promise.reject(err);
  }
);

/**
 * Changing the password ends every session, this phone's included, and the answer carries a new one.
 * Older servers send none; then the current one is kept.
 */
export async function changePassword(currentPassword: string, newPassword: string) {
  const response = await api.post('/auth/change-password', { currentPassword, newPassword });
  const session = response.data?.data;
  if (session?.token && session?.refreshToken) {
    await saveTokens(session.token, session.refreshToken);
  }
}

export default api;
export { BASE_URL };
