import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getTokens, clearTokens, saveTokens, saveDriverId, getDriverId, saveAvailability, getAvailability, saveAccount, getAccount } from '../core/storage/storage';
import api, { onAuthExpired, isSessionRejected } from '../core/api/client';
import type { LoginResponse } from '../core/api/types';
import { stopNativeLocation } from '../features/location/services/NativeLocationModule';
import { useLocationTracking } from '../features/location/hooks/useLocationTracking';
import PermissionPrompts from '../features/permissions/PermissionPrompts';
import { registerFcmToken } from '../core/notifications/registerFcmToken';
import messaging from '@react-native-firebase/messaging';

/** The two kinds of account that can use the app. */
export type Role = 'DRIVER' | 'AGENT';

const SIGNED_OUT = {
  isLoading: false, isAuthenticated: false, driverId: null, role: null, userId: null,
  availability: false, mustChangePassword: false,
};

/** What to keep from a sign-in answer; nothing if this account has no screens here. */
function accountFrom(data: (LoginResponse & { role?: string; userId?: string }) | undefined) {
  if (data?.role === 'AGENT' && data.userId) {
    return { role: 'AGENT' as Role, userId: data.userId, driverId: null, availability: false };
  }
  if (data?.driverId) {
    return { role: 'DRIVER' as Role, userId: data.userId ?? null, driverId: data.driverId, availability: data.availability };
  }
  return null;
}

async function remember(data: LoginResponse, account: NonNullable<ReturnType<typeof accountFrom>>) {
  await saveTokens(data.token, data.refreshToken);
  await saveAccount(account.role, account.userId ?? '');
  if (account.driverId) {
    await saveDriverId(account.driverId);
    await saveAvailability(account.availability);
  }
}

interface AuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  driverId: string | null;
  role: Role | null;
  userId: string | null;
  availability: boolean;
  mustChangePassword: boolean;
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateAvailability: (available: boolean) => void;
  setAvailability: (available: boolean) => Promise<void>;
  clearMustChangePassword: () => void;
  registerFcmNavigationHandler: (handler: (orderId: string, isAuthenticated: boolean) => void) => () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

let fcmNavigationHandler: ((orderId: string, isAuthenticated: boolean) => void) | null = null;
let fcmDeepLinkingInitialized = false;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    isLoading: true,
    isAuthenticated: false,
    driverId: null,
    role: null,
    userId: null,
    availability: false,
    mustChangePassword: false,
  });

  useLocationTracking(state.isAuthenticated ? state.driverId : null);

  // Signed out, by the button or by the server: nothing may go on sharing the location.
  useEffect(() => {
    if (!state.isLoading && !state.isAuthenticated) stopNativeLocation();
  }, [state.isLoading, state.isAuthenticated]);

  useEffect(() => {
    checkAuth();
    const unsub = onAuthExpired(() => setState(SIGNED_OUT));
    return unsub;
  }, []);

  async function checkAuth() {
    try {
      const tokens = await getTokens();
      if (tokens?.refreshToken) {
        try {
          const response = await api.post('/auth/refresh', {
            refreshToken: tokens.refreshToken,
          });
          const data = response.data?.data as LoginResponse;
          const account = accountFrom(data);
          if (account) {
            await remember(data, account);
            setState({ ...account, isLoading: false, isAuthenticated: true, mustChangePassword: data.mustChangePassword ?? false });
            registerFcmToken(account.role);
            setupFcmDeepLinking();
            return;
          }
          await clearTokens(); // no screens here for this kind of account
        } catch (error) {
          if (isSessionRejected(error)) {
            await clearTokens();
          } else {
            // Offline or server down: stay signed in with what was saved last time.
            const driverId = await getDriverId();
            const saved = await getAccount();
            // Sessions from before roles were saved have only a driver id.
            const role: Role | null = saved.role ?? (driverId ? 'DRIVER' : null);
            if (role === 'AGENT' ? saved.userId : driverId) {
              const availability = await getAvailability();
              setState((prev) => ({ ...prev, isLoading: false, isAuthenticated: true, role, userId: saved.userId, driverId, availability }));
              registerFcmToken(role!);
              setupFcmDeepLinking();
              return;
            }
          }
        }
      }
    } catch {}
    setState(SIGNED_OUT);
  }

  const login = useCallback(async (email: string, password: string) => {
    if (__DEV__) console.log('[Auth] Login attempt:', email);
    const response = await api.post('/auth/login', { email, password });
    const data = response.data?.data as LoginResponse;
    if (!data) throw new Error('Login failed: no data in response');
    const account = accountFrom(data);
    if (!account) throw new Error("This account can't use eBee Go.");

    await remember(data, account);
    setState({ ...account, isLoading: false, isAuthenticated: true, mustChangePassword: data.mustChangePassword ?? false });

    registerFcmToken(account.role);
    setupFcmDeepLinking();
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch {}
    await clearTokens();
    setState(SIGNED_OUT);
  }, []);

  const setAvailability = useCallback(async (available: boolean) => {
    await api.patch('/driver/availability', { availability: available });
    await saveAvailability(available);
    setState((prev) => ({ ...prev, availability: available }));
  }, []);

  const updateAvailability = useCallback((available: boolean) => {
    setState((prev) => ({ ...prev, availability: available }));
  }, []);

    function registerFcmNavigationHandler(handler: (orderId: string, isAuthenticated: boolean) => void) {
    fcmNavigationHandler = handler;
    return () => {
      if (fcmNavigationHandler === handler) {
        fcmNavigationHandler = null;
      }
    };
  }

  const clearMustChangePassword = useCallback(() => {
    setState((prev) => ({ ...prev, mustChangePassword: false }));
  }, []);

  function extractOrderId(data: Record<string, any> | undefined): string | null {
    if (!data) return null;
    const type = data.type as string | undefined;
    const orderId = data.orderId as string | undefined;
    const deliveryTypes = ['delivery_assigned', 'delivery_status', 'delivery_retry', 'delivery_failed', 'delivery_failed_permanent'];
    if (type && deliveryTypes.includes(type) && orderId) {
      return orderId;
    }
    // Agent pushes name the order as referenceId.
    if (type && (type.startsWith('order_') || type === 'delivery_failed') && data.referenceId) {
      return data.referenceId as string;
    }
    return null;
  }

  function setupFcmDeepLinking() {
    if (fcmDeepLinkingInitialized) return;
    fcmDeepLinkingInitialized = true;

    try {
      const unsubOnOpened = messaging().onNotificationOpenedApp((remoteMessage) => {
        const orderId = extractOrderId(remoteMessage.data as Record<string, any>);
        const handler = fcmNavigationHandler;
        if (!orderId || !handler) return;
        handler(orderId, state.isAuthenticated);
      });

      messaging().getInitialNotification().then((remoteMessage) => {
        if (remoteMessage) {
          const orderId = extractOrderId(remoteMessage.data as Record<string, any>);
          const handler = fcmNavigationHandler;
          if (orderId && handler) {
            setTimeout(() => {
              handler(orderId, state.isAuthenticated);
            }, 500);
          }
        }
      }).catch(() => {});

      return () => unsubOnOpened();
    } catch {}
  }

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateAvailability, setAvailability, clearMustChangePassword, registerFcmNavigationHandler }}>
      {children}
      {/* Location and the like are only needed for deliveries. */}
      {state.role !== 'AGENT' && <PermissionPrompts />}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
