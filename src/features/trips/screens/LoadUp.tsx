import React from 'react';
import { View } from 'react-native';
import api from '../../../core/api/client';
import SwipeToConfirm from '../../../shared/components/SwipeToConfirm';
import { Muted, Row, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { colors } from '../../../shared/theme';
import type { DriverDelivery } from '../../../core/api/types';
import { useTrip } from '../TripContext';
import { areaOf, plural, parcelOf } from '../summary';

/** The list to check against what goes into the vehicle. */
export function LoadList({ orders }: { orders: DriverDelivery[] }) {
  return (
    <>
      <Title style={{ marginTop: 6 }}>Load {plural(orders.length, 'order')}</Title>
      <Muted>Swipe once when everything is in.</Muted>
      <View style={{ marginTop: 8 }}>
        {orders.map((o, i) => (
          <Row key={o.orderId} title={o.customer.name} sub={`${areaOf(o)}\n${parcelOf(o)}`} last={i === orders.length - 1} />
        ))}
      </View>
    </>
  );
}

/** One swipe marks every waiting order as picked up. */
export function LoadSwipe({ orders, onLoaded }: { orders: DriverDelivery[]; onLoaded?: () => void }) {
  const { refresh } = useTrip();
  const toast = useToast();

  async function confirm() {
    try {
      for (const o of orders) {
        await api.patch(`/driver/deliveries/${o.orderId}/status`, { status: 'PICKED_UP' });
      }
      haptics.confirm();
      await refresh();
      onLoaded?.();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not mark all as loaded' });
      await refresh();
    }
  }

  return <SwipeToConfirm label="Swipe: all loaded" color={colors.primary} onConfirm={confirm} />;
}
