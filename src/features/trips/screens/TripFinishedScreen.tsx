import React from 'react';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Notice } from '../../../shared/components/ui';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';

export default function TripFinishedScreen() {
  const { delivered, failed, km } = useRoute<RouteProp<RootStackParamList, 'TripFinished'>>().params;
  const navigation = useNavigation<RootStackNav>();
  const line = [`${delivered} delivered`, `${failed} failed`, km != null ? `${km} km` : ''].filter(Boolean).join(' · ');

  return (
    <Screen footer={<Button title="Done" onPress={() => navigation.popTo('MainTabs', { screen: 'Home' } as never)} />}>
      <Notice mood="excited" title="Trip finished" sub={line} />
    </Screen>
  );
}
