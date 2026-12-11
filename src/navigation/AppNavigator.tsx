import React from 'react';
import { createBottomTabNavigator, type BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useReducedMotion } from 'react-native-reanimated';

import DashboardScreen from '../features/dashboard/screens/DashboardScreen';
import FloatingTabBar from './FloatingTabBar';
import { TripProvider, useTrip } from '../features/trips/TripContext';
import TripScreen from '../features/trips/screens/TripScreen';
import LoadUpScreen from '../features/trips/screens/LoadUpScreen';
import FinishTripScreen from '../features/trips/screens/FinishTripScreen';
import TripFinishedScreen from '../features/trips/screens/TripFinishedScreen';
import DeliveryDetailScreen from '../features/deliveries/screens/DeliveryDetailScreen';
import DeliveryCompleteScreen from '../features/deliveries/screens/DeliveryCompleteScreen';
import ProfileScreen from '../features/profile/screens/ProfileScreen';
import ChangePasswordScreen from '../features/profile/screens/ChangePasswordScreen';
import ExpensesScreen from '../features/expenses/screens/ExpensesScreen';
import CreateExpenseScreen from '../features/expenses/screens/CreateExpenseScreen';
import StatsScreen from '../features/stats/screens/StatsScreen';
import AlertsScreen from '../features/alerts/screens/AlertsScreen';
import AlertDetailScreen from '../features/alerts/screens/AlertDetailScreen';
import LiveLocationScreen from '../features/location/screens/LiveLocationScreen';
import MoreScreen from '../features/more/screens/MoreScreen';
import LiveUpdates from '../features/live/LiveUpdates';
import type { RootStackParamList, TabParamList } from './types';

const Tab = createBottomTabNavigator<TabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();

function DriverTabBar(props: BottomTabBarProps) {
  const { unread } = useTrip();
  return <FloatingTabBar {...props} unread={unread} />;
}

function MainTabs() {
  return (
    <Tab.Navigator tabBar={(props) => <DriverTabBar {...props} />} screenOptions={{ headerShown: false, animation: 'fade' }}>
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Trip" component={TripScreen} />
      <Tab.Screen name="Expenses" component={ExpensesScreen} />
      <Tab.Screen name="Alerts" component={AlertsScreen} />
      <Tab.Screen name="Profile" component={MoreScreen} />
    </Tab.Navigator>
  );
}

export default function AppNavigator() {
  const reduceMotion = useReducedMotion();
  // Pages slide in from the side; a task you start and finish (complete, new expense) comes up from below.
  const push = reduceMotion ? 'fade' as const : 'slide_from_right' as const;
  const task = reduceMotion ? 'fade' as const : 'slide_from_bottom' as const;

  return (
    <TripProvider>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: push }}>
        <Stack.Screen name="MainTabs" component={MainTabs} />
        <Stack.Screen name="DeliveryDetail" component={DeliveryDetailScreen} />
        <Stack.Screen name="DeliveryComplete" component={DeliveryCompleteScreen} options={{ animation: task }} />
        <Stack.Screen name="LoadUp" component={LoadUpScreen} options={{ animation: task }} />
        <Stack.Screen name="FinishTrip" component={FinishTripScreen} options={{ animation: task }} />
        <Stack.Screen name="EditProfile" component={ProfileScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <Stack.Screen name="CreateExpense" component={CreateExpenseScreen} options={{ animation: task }} />
        <Stack.Screen name="Stats" component={StatsScreen} />
        <Stack.Screen name="AlertDetail" component={AlertDetailScreen} />
        <Stack.Screen name="LiveLocation" component={LiveLocationScreen} />
        <Stack.Screen name="TripFinished" component={TripFinishedScreen} options={{ animation: 'fade', gestureEnabled: false }} />
      </Stack.Navigator>
      <LiveUpdates />
    </TripProvider>
  );
}
