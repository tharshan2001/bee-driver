import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useReducedMotion } from 'react-native-reanimated';

import SlimTabBar from './SlimTabBar';
import { AgentProvider } from '../features/agent/AgentContext';
import ShopScreen from '../features/agent/screens/ShopScreen';
import ProductScreen from '../features/agent/screens/ProductScreen';
import CartScreen from '../features/agent/screens/CartScreen';
import CustomerScreen from '../features/agent/screens/CustomerScreen';
import NewCustomerScreen from '../features/agent/screens/NewCustomerScreen';
import ReviewScreen from '../features/agent/screens/ReviewScreen';
import PlacedScreen from '../features/agent/screens/PlacedScreen';
import OrdersScreen from '../features/agent/screens/OrdersScreen';
import OrderScreen from '../features/agent/screens/OrderScreen';
import EarningsScreen from '../features/agent/screens/EarningsScreen';
import AlertsScreen from '../features/agent/screens/AlertsScreen';
import ProfileScreen from '../features/agent/screens/ProfileScreen';
import PayoutsScreen from '../features/agent/screens/PayoutsScreen';
import ChangePasswordScreen from '../features/profile/screens/ChangePasswordScreen';
import type { RootStackParamList, TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function AgentTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <SlimTabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tab.Screen name="Shop" component={ShopScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Earnings" component={EarningsScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function AgentNavigator({ userId }: { userId: string }) {
  const reduceMotion = useReducedMotion();
  const push = reduceMotion ? 'fade' as const : 'slide_from_right' as const;

  return (
    <AgentProvider userId={userId}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: push }}>
        <Stack.Screen name="MainTabs" component={AgentTabs} />
        <Stack.Screen name="Product" component={ProductScreen} options={{ presentation: 'transparentModal', animation: 'none' }} />
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="PickCustomer" component={CustomerScreen} />
        <Stack.Screen name="Customers" component={CustomerScreen} />
        <Stack.Screen name="NewCustomer" component={NewCustomerScreen} />
        <Stack.Screen name="ReviewOrder" component={ReviewScreen} />
        <Stack.Screen name="OrderPlaced" component={PlacedScreen} options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="AgentOrder" component={OrderScreen} />
        <Stack.Screen name="AgentAlerts" component={AlertsScreen} />
        <Stack.Screen name="Payouts" component={PayoutsScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
      </Stack.Navigator>
    </AgentProvider>
  );
}
