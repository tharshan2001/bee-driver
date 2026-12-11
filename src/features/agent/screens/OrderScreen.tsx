import React, { useEffect, useState } from 'react';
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
import { fetchOrder, fetchPhotos } from '../api';
import { lkr, stageOf } from '../format';
import { Pill, ProductImage, useLoad } from '../parts';

const STEPS = ['Order placed', 'Being packed', 'On the way', 'Delivered'];
const REACHED: Record<string, number> = { 'Order placed': 1, 'Being packed': 2, 'On the way': 3, Delivered: 4 };

export default function OrderScreen() {
  const { orderId } = useRoute<RouteProp<RootStackParamList, 'AgentOrder'>>().params;
  const { data: order, error, refreshing, refresh, reload } = useLoad(() => fetchOrder(orderId));

  const [photos, setPhotos] = useState<Record<string, string | undefined>>({});
  const ids = order?.items?.map((item) => item.productId).join() ?? '';
  useEffect(() => {
    if (ids) fetchPhotos(ids.split(',')).then(setPhotos);
  }, [ids]);

  if (!order) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;

  const stage = stageOf(order);
  const reached = REACHED[stage.label];

  return (
    <Screen back={order.orderNumber} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Card style={{ marginTop: 0 }}>
        <Title size={18}>{order.customerName || 'Walk-in'}</Title>
        <Muted>{[order.customerPhone, formatDateTime(order.createdAt)].filter(Boolean).join(' · ')}</Muted>
      </Card>
      <Card>
        {order.items?.map((item) => (
          <View key={item.id} style={styles.item}>
            <ProductImage product={{ imageUrls: photos[item.productId] ? [photos[item.productId]!] : [] }} size={52} />
            <View style={{ flex: 1 }}>
              <Text style={styles.text} numberOfLines={2}>{item.productName}</Text>
              <Muted style={[type.caption, figures]}>
                {item.quantity}{item.salesUnitName ? ` ${item.salesUnitName}` : ''} × {lkr(item.unitPrice)}
              </Muted>
            </View>
            <Text style={styles.price}>{lkr(item.subtotal)}</Text>
          </View>
        ))}
        <View style={styles.total}>
          <Muted style={{ flex: 1 }}>Total</Muted>
          <Title size={type.amount.fontSize} style={figures}>{lkr(order.totalAmount)}</Title>
        </View>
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
    </Screen>
  );
}

const styles = StyleSheet.create({
  bee: { alignSelf: 'center', marginTop: 14 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  mark: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.separator },
  done: { backgroundColor: colors.success },
  text: { fontFamily: fonts.body, ...type.body, color: colors.textPrimary },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 },
  price: { fontFamily: fonts.title, ...type.price, ...figures, color: colors.textPrimary },
  total: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: colors.separator, marginTop: 6, paddingTop: 10 },
});
