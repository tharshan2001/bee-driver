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
  // Agent
  Product: { product: import('../features/agent/api').Product; from?: { x: number; y: number; w: number; h: number } };
  Cart: undefined;
  PickCustomer: undefined;
  Customers: undefined;
  /** `browsing`: opened from the customer list, not while ordering. */
  NewCustomer: { browsing?: boolean } | undefined;
  ReviewOrder: undefined;
  OrderPlaced: { id: string; number: string; customer: string };
  AgentOrder: { orderId: string };
  AgentAlerts: undefined;
  Payouts: undefined;
};

export type TabParamList = {
  Home: undefined;
  Trip: undefined;
  Expenses: undefined;
  Alerts: undefined;
  Profile: undefined;
  // Agent
  Shop: undefined;
  Orders: undefined;
  Earnings: undefined;
};

export type RootStackNav = NativeStackNavigationProp<RootStackParamList>;
export type TabNav = BottomTabNavigationProp<TabParamList>;
