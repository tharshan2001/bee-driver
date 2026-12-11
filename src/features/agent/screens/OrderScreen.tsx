import React from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import Mascot from '../../../shared/components/Mascot';
import { Card, Muted, Title } from '../../../shared/components/ui';
import { formatDateTime } from '../../../core/utils/helpers';
import { colors, fonts, type, figures } from '../../../shared/theme';
import type { RootStackParamList } from '../../../navigation/types';
import { fetchOrder } from '../api';
import { lkr, stageOf } from '../format';
import { Pill, useLoad } from '../parts';

const STEPS = ['Order placed', 'Being packed', 'On the way', 'Delivered'];
const REACHED: Record<string, number> = { 'Order placed': 1, 'Being packed': 2, 'On the way': 3, Delivered: 4 };

export default function OrderScreen() {
  const { orderId } = useRoute<RouteProp<RootStackParamList, 'AgentOrder'>>().params;
  const { data: order, error, refreshing, refresh, reload } = useLoad(() => fetchOrder(orderId));

  if (!order) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;

  const stage = stageOf(order);
  const reached = REACHED[stage.label];

  return (
    <Screen back={order.orderNumber} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Card style={{ marginTop: 0 }}>
        <Title size={18}>{order.customerName || 'Walk-in'}</Title>
        <Muted>{[order.customerPhone, formatDateTime(order.createdAt)].filter(Boolean).join(' · ')}</Muted>
      </Card>
      {stage.label === 'On the way' && <Mascot mood="parcel" height={120} style={styles.bee} />}
      {reached ? (
        <Card>
          {STEPS.map((step, i) => (
            <View key={step} style={styles.step}>
              <View style={[styles.mark, i < reached && styles.done]} />
              <Text style={styles.text}>{step}</Text>
            </View>
          ))}
        </Card>
      ) : (
        <Card>
          <View style={{ alignItems: 'flex-start', gap: 8 }}>
            <Pill stage={stage} />
            {!!order.deliveryFailureReason && <Text style={styles.text}>{order.deliveryFailureReason}</Text>}
          </View>
        </Card>
      )}
      <View style={{ marginTop: 14 }}>
        {order.items?.map((item) => (
          <View key={item.id} style={styles.item}>
            <Text style={[styles.text, { flex: 1 }]}>{item.productName} × {item.quantity}</Text>
            <Text style={styles.text}>{lkr(item.subtotal)}</Text>
          </View>
        ))}
        <View style={styles.item}>
          <Muted style={{ flex: 1 }}>Total</Muted>
          <Title size={24} style={figures}>{lkr(order.totalAmount)}</Title>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  bee: { alignSelf: 'center', marginTop: 14 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  mark: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.separator },
  done: { backgroundColor: colors.success },
  text: { fontFamily: fonts.body, ...type.body, color: colors.textPrimary },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
});
