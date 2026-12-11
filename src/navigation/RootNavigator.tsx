import React, { useEffect, useRef } from 'react';
import { NavigationContainer, NavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../context/AuthContext';
import LoginScreen from '../features/auth/screens/LoginScreen';
import SetPasswordScreen from '../features/auth/screens/SetPasswordScreen';
import ForgotPasswordScreen from '../features/auth/screens/ForgotPasswordScreen';
import SplashScreen from '../features/splash/screens/SplashScreen';
import AppNavigator from './AppNavigator';
import AgentNavigator from './AgentNavigator';

type RootParamList = {
  Splash: undefined;
  Login: undefined;
  SetPassword: undefined;
  ForgotPassword: undefined;
  App: undefined;
};

const RootStack = createNativeStackNavigator<RootParamList>();

function navigateToOrder(orderId: string, screen: 'DeliveryDetail' | 'AgentOrder', navigationRef: React.RefObject<NavigationContainerRef<RootParamList> | null>) {
  const nav = navigationRef.current;
  if (!nav) return;
  nav.navigate('App' as any, { screen, params: { orderId } });
}

export default function RootNavigator() {
  const { isAuthenticated, mustChangePassword, role, userId, registerFcmNavigationHandler } = useAuth();
  // The tap handler outlives renders, so it reads the role from here.
  const screenRef = useRef<'DeliveryDetail' | 'AgentOrder'>('DeliveryDetail');
  screenRef.current = role === 'AGENT' ? 'AgentOrder' : 'DeliveryDetail';
  const navigationRef = useRef<NavigationContainerRef<RootParamList>>(null);
  const pendingScreenRef = useRef<{ name: string; orderId: string } | null>(null);
  const isAuthenticatedRef = useRef(isAuthenticated);

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    const unregister = registerFcmNavigationHandler((orderId, isAuth) => {
      if (isAuth) {
        navigateToOrder(orderId, screenRef.current, navigationRef);
      } else {
        pendingScreenRef.current = { name: screenRef.current, orderId };
      }
    });
    return unregister;
  }, [registerFcmNavigationHandler]);

  useEffect(() => {
    if (isAuthenticated && pendingScreenRef.current) {
      const pending = pendingScreenRef.current;
      pendingScreenRef.current = null;
      setTimeout(() => navigateToOrder(pending.orderId, screenRef.current, navigationRef), 600);
    }
  }, [isAuthenticated]);

  return (
    <NavigationContainer ref={navigationRef}>
      {/* Splash, sign-in and the app cross-fade into each other. */}
      <RootStack.Navigator screenOptions={{ headerShown: false, animation: 'fade' }}>
        <RootStack.Screen name="Splash" component={SplashScreen} />
        {isAuthenticated ? (
          mustChangePassword ? (
            <RootStack.Screen name="SetPassword" component={SetPasswordScreen} />
          ) : (
            <RootStack.Screen name="App">
              {() => (role === 'AGENT' ? <AgentNavigator userId={userId!} /> : <AppNavigator />)}
            </RootStack.Screen>
          )
        ) : (
          <RootStack.Screen
            name="Login"
            component={LoginScreen}
            options={{ animationTypeForReplace: 'pop' }}
          />
        )}
        <RootStack.Screen
          name="ForgotPassword"
          component={ForgotPasswordScreen}
          options={{ animationTypeForReplace: 'push' }}
        />
      </RootStack.Navigator>
    </NavigationContainer>
  );
}
