import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getTokens, clearTokens, saveTokens, saveDriverId, getDriverId, saveAvailability, getAvailability } from '../core/storage/storage';
import api, { onAuthExpired, isSessionRejected } from '../core/api/client';
import type { LoginResponse } from '../core/api/types';
import { stopNativeLocation } from '../features/location/services/NativeLocationModule';
import { useLocationTracking } from '../features/location/hooks/useLocationTracking';
import PermissionPrompts from '../features/permissions/PermissionPrompts';
import { registerFcmToken } from '../core/notifications/registerFcmToken';
import messaging from '@react-native-firebase/messaging';

interface AuthState {
  isLoading: boolean;
  isAuthenticated: boolean;
  driverId: string | null;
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
    const unsub = onAuthExpired(() => {
      setState({ isLoading: false, isAuthenticated: false, driverId: null, availability: false, mustChangePassword: false });
    });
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
          if (data?.driverId) {
            await saveTokens(data.token, data.refreshToken);
            await saveDriverId(data.driverId);
            await saveAvailability(data.availability);
            setState((prev) => ({
              ...prev,
              isLoading: false,
              isAuthenticated: true,
              driverId: data.driverId,
              availability: data.availability,
              mustChangePassword: data.mustChangePassword ?? false,
            }));
            registerFcmToken();
            setupFcmDeepLinking();
            return;
          }
          await clearTokens(); // not a driver account
        } catch (error) {
          if (isSessionRejected(error)) {
            await clearTokens();
          } else {
            // Offline or server down: stay signed in with what was saved last time.
            const driverId = await getDriverId();
            if (driverId) {
              const availability = await getAvailability();
              setState((prev) => ({ ...prev, isLoading: false, isAuthenticated: true, driverId, availability }));
              registerFcmToken();
              setupFcmDeepLinking();
              return;
            }
          }
        }
      }
    } catch {}
    setState({ isLoading: false, isAuthenticated: false, driverId: null, availability: false, mustChangePassword: false });
  }

  const login = useCallback(async (email: string, password: string) => {
    if (__DEV__) console.log('[Auth] Login attempt:', email);
    // role: the server refuses accounts that aren't drivers.
    const response = await api.post('/auth/login', { email, password, role: 'DRIVER' });
    if (__DEV__) console.log('[Auth] Login response:', JSON.stringify(response.data));
    const data = response.data?.data as LoginResponse;
    if (!data) throw new Error('Login failed: no data in response');
    if (!data.driverId) throw new Error("This account can't use eBee Go.");

    await saveTokens(data.token, data.refreshToken);
    await saveDriverId(data.driverId);
    await saveAvailability(data.availability);

    setState((prev) => ({
      ...prev,
      isLoading: false,
      isAuthenticated: true,
      driverId: data.driverId,
      availability: data.availability,
      mustChangePassword: data.mustChangePassword ?? false,
    }));
    if (__DEV__) console.log('[Auth] Login successful, driverId:', data.driverId);

    registerFcmToken();
    setupFcmDeepLinking();
  }, []);

  const logout = useCallback(async () => {
    try { await api.post('/auth/logout'); } catch {}
    await clearTokens();
    setState({ isLoading: false, isAuthenticated: false, driverId: null, availability: false, mustChangePassword: false });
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
      <PermissionPrompts />
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
