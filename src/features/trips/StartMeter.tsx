import React, { useState } from 'react';
import api from '../../core/api/client';
import Button from '../../shared/components/Button';
import TextField from '../../shared/components/TextField';
import { Muted, Title } from '../../shared/components/ui';
import { useToast } from '../../shared/context/ToastContext';
import { haptics } from '../../shared/haptics';
import { useTrip } from './TripContext';

/** The reading to take once, before the first stop. The trip stays hidden until it is saved. */
export default function StartMeter() {
  const { trip, refresh } = useTrip();
  const toast = useToast();
  const [km, setKm] = useState('');
  const [saving, setSaving] = useState(false);

  async function save() {
    const value = Number(km.trim().replace(/,/g, ''));
    if (!km.trim() || !(value >= 0)) {
      haptics.error();
      toast.show({ type: 'error', title: 'Enter what the meter says' });
      return;
    }
    setSaving(true);
    try {
      await api.patch(`/driver/trips/${trip!.id}/start-meter`, null, { params: { startMeterKm: value } });
      haptics.success();
      await refresh();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not save the meter' });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Title style={{ marginTop: 8 }}>What does the meter say?</Title>
      <Muted>Look at the dashboard before you drive off.</Muted>
      <TextField label="Meter (km)" value={km} onChangeText={setKm} keyboardType="decimal-pad" placeholder="0" />
      <Button title="Save and start" onPress={save} loading={saving} style={{ marginTop: 16 }} />
    </>
  );
}

/** The meter is still to be taken: running trip, no reading yet. */
export const needsStartMeter = (trip: { status: string; startMeterKm?: number | null } | null) =>
  !!trip && trip.status === 'IN_PROGRESS' && trip.startMeterKm == null;
