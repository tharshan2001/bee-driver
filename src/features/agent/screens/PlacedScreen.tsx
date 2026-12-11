import React from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Notice } from '../../../shared/components/ui';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';

export default function PlacedScreen() {
  const { id, number, customer } = useRoute<RouteProp<RootStackParamList, 'OrderPlaced'>>().params;
  const navigation = useNavigation<RootStackNav>();
  return (
    <Screen footer={(
      <>
        <Button variant="quiet" title="See the order" onPress={() => navigation.replace('AgentOrder', { orderId: id })} />
        <Button title="Back to shop" style={{ marginTop: 10 }} onPress={() => navigation.popTo('MainTabs')} />
      </>
    )}>
      <Notice mood="excited" height={220} title="Order placed" sub={`${number} for ${customer}`} />
    </Screen>
  );
}
