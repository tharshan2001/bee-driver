import React from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import { Notice, Row } from '../../../shared/components/ui';
import { formatAmount } from '../../../core/utils/helpers';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import { useTrip } from '../TripContext';
import { areaOf, summarise } from '../summary';

const time = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '');

/** What was delivered, or what could not be. */
export default function OrderListScreen() {
  const { kind } = useRoute<RouteProp<RootStackParamList, 'OrderList'>>().params;
  const navigation = useNavigation<RootStackNav>();
  const { deliveries } = useTrip();
  const s = summarise(deliveries);
  const delivered = kind === 'delivered';
  const list = delivered ? s.delivered : s.failed;

  return (
    <Screen back={delivered ? 'Delivered' : 'Failed'}>
      {list.length === 0 && <Notice mood={delivered ? 'calm' : 'thinking'} title={delivered ? 'Nothing delivered yet' : 'Nothing has failed'} />}
      {list.map((d, i) => (
        <Row key={d.orderId} title={d.customer.name} last={i === list.length - 1}
          sub={[areaOf(d), delivered ? time(d.deliveredAt) : d.deliveryFailureReason].filter(Boolean).join(' · ')}
          right={delivered && d.orderInfo.total ? formatAmount(d.orderInfo.total) : undefined}
          onPress={() => navigation.navigate('DeliveryDetail', { orderId: d.orderId })} />
      ))}
      {!delivered && list.length > 0 && <Notice mood="thinking" title="" height={140} />}
    </Screen>
  );
}
