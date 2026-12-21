import React, { useState } from 'react';
import { View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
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
  const [meter, setMeter] = useState('');

  if (!trip) return <Screen back="Finish trip"><Notice mood="calm" title="No trip to finish" /></Screen>;

  const s = summarise(deliveries);
  const spent = (trip.expenses ?? []).reduce((sum, e) => sum + (e.amount || 0), 0);
  const end = meter.trim() ? Number(meter.trim().replace(/,/g, '')) : NaN;
  const start = trip.startMeterKm ?? null;
  const valid = end >= 0 && (start == null || end >= start);
  const distance = valid && start != null ? Math.round((end - start) * 10) / 10 : null;

  async function finish() {
    if (!valid) {
      haptics.error();
      toast.show({ type: 'error', title: start != null && end < start ? 'The meter is below where you started' : 'Enter what the meter says' });
      return;
    }
    try {
      await api.patch(`/driver/trips/${trip!.id}/complete`, null, { params: { endMeterKm: end } });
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
    <Screen back="Finish trip" footer={valid
      ? <SwipeToConfirm label="Swipe to finish trip" color={colors.primary} onConfirm={finish} />
      : <Button title="Swipe to finish trip" disabled onPress={() => {}} variant="quiet" />}>
      <Title style={{ marginTop: 8 }}>What does the meter say now?</Title>
      <TextField label="Meter (km)" value={meter} onChangeText={setMeter} keyboardType="decimal-pad" />
      <View style={{ marginTop: 14 }}>
        <Row title="Distance" right={distance != null ? `${distance} km` : '—'} />
        <Row title="Delivered" right={`${s.delivered.length}`} />
        <Row title="Failed" sub={s.failed.length > 0 ? 'Goes back to be sent again' : undefined} right={`${s.failed.length}`} />
        <Row title="Trip expenses" right={spent > 0 ? `LKR ${formatAmount(spent)}` : 'None'} last />
      </View>
    </Screen>
  );
}
