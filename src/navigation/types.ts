import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NavigatorScreenParams } from '@react-navigation/native';
import type { Alert } from '../core/api/types';

export type RootStackParamList = {
  MainTabs: NavigatorScreenParams<TabParamList> | undefined;
  DeliveryDetail: { orderId: string };
  DeliveryComplete: { orderId: string };
  Profile: undefined; // the tab
  EditProfile: undefined;
  ChangePassword: undefined;
  CreateExpense: { tripId?: string } | undefined;
  Stats: undefined;
  LoadUp: undefined;
  FinishTrip: undefined;
  TripFinished: { name: string; delivered: number; failed: number; km: number | null };
  AlertDetail: { alert: Alert };
  LiveLocation: undefined;
  ForgotPassword: undefined;
};

export type TabParamList = {
  Home: undefined;
  Trip: undefined;
  Expenses: undefined;
  Alerts: undefined;
  Profile: undefined;
};

export type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
export type TabNav = BottomTabNavigationProp<TabParamList>;
