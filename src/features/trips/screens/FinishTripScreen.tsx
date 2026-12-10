import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import SwipeToConfirm from '../../../shared/components/SwipeToConfirm';
import TextField from '../../../shared/components/TextField';
import { Notice, Row, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { formatAmount } from '../../../core/utils/helpers';
import { colors } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { useTrip } from '../TripContext';
import { summarise } from '../summary';

export default function FinishTripScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { trip, deliveries, refresh, saveLastTrip } = useTrip();
  const [km, setKm] = useState(trip?.mileageKm ? `${trip.mileageKm}` : '');

  if (!trip) return <Screen back="Finish trip"><Notice mood="calm" title="No trip to finish" /></Screen>;

  const s = summarise(deliveries);
  const spent = (trip.expenses ?? []).reduce((sum, e) => sum + (e.amount || 0), 0);

  async function finish() {
    const distance = km.trim() ? Number(km.trim().replace(',', '.')) : null;
    if (distance !== null && !(distance >= 0)) {
      haptics.error();
      toast.show({ type: 'error', title: 'Enter the distance in kilometres' });
      return;
    }
    try {
      if (distance !== null) {
        await api.patch(`/driver/trips/${trip!.id}/mileage`, null, { params: { mileageKm: distance } });
      }
      await api.patch(`/driver/trips/${trip!.id}/complete`);
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not finish the trip' });
      return;
    }
    haptics.success();
    const summary = { name: trip!.name, delivered: s.delivered.length, failed: s.failed.length, km: distance };
    saveLastTrip(summary);
    navigation.replace('TripFinished', summary);
    refresh();
  }

  return (
    <Screen back="Finish trip" footer={<SwipeToConfirm label="Swipe to finish trip" color={colors.primary} onConfirm={finish} />}>
      <Title style={{ marginTop: 8 }}>How far did you drive?</Title>
      <TextField label="Distance (km)" value={km} onChangeText={setKm} keyboardType="decimal-pad" />
      <View style={{ marginTop: 14 }}>
        <Row title="Delivered" right={`${s.delivered.length}`} />
        <Row title="Failed" sub={s.failed.length > 0 ? 'Goes back to be sent again' : undefined} right={`${s.failed.length}`} />
        <Row title="Trip expenses" right={spent > 0 ? `LKR ${formatAmount(spent)}` : 'None'} last />
      </View>
    </Screen>
  );
}
