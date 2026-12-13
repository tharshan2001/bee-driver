import React, { useCallback, useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import { onLiveChange } from '../../../core/live';
import type { Expense } from '../../../core/api/types';
import type { RootStackNav } from '../../../navigation/types';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Muted, Notice, Row, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { formatAmount } from '../../../core/utils/helpers';
import { colors } from '../../../shared/theme';
import { useTrip } from '../../trips/TripContext';

const title = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ');

// Within one trip the year says nothing.
const day = (v: string) => new Date(v).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const STATUS_COLOR: Record<string, string> = {
  PENDING: colors.primaryText, APPROVED: colors.success, PAID: colors.success, REJECTED: colors.danger,
};

export default function ExpensesScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { trip } = useTrip();
  const [data, setData] = useState<Expense[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await api.get('/driver/expenses');
      setData(res.data?.data ?? []);
    } catch {
      toast.show({ type: 'error', title: 'Could not load expenses' });
    } finally {
      setRefreshing(false);
    }
  }, [toast]);

  useFocusEffect(useCallback(() => { load(); }, [load]));
  useEffect(() => onLiveChange(load), [load]);

  // Only the current trip's; older ones stay with the office.
  const mine = trip && data ? data.filter((e) => e.tripId === trip.id) : [];
  // A rejected claim is money the office is not counting.
  const total = mine.filter((e) => e.status !== 'REJECTED').reduce((sum, e) => sum + e.amount, 0);

  const waiting = mine.filter((e) => e.status === 'PENDING').reduce((sum, e) => sum + e.amount, 0);

  return (
    <Screen tab
      header={<>
        <Title>Expenses</Title>
        {trip && mine.length > 0 && <>
          <Muted style={{ marginTop: 12 }}>Total</Muted>
          <Title size={24}>LKR {formatAmount(total)}</Title>
          {waiting > 0 && <Muted>LKR {formatAmount(waiting)} waiting for approval</Muted>}
        </>}
      </>}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      footer={trip ? <Button title="Add expense" icon="add" onPress={() => navigation.navigate('CreateExpense', { tripId: trip.id })} /> : null}>
      {data && !trip && <Notice mood="calm" title="No trip right now" sub="Expenses are added to a trip." />}
      {data && trip && mine.length === 0 && <Notice mood="calm" title="No expenses yet" sub={`Nothing added to ${trip.name}.`} />}
      {trip && mine.length > 0 && (
        <>
          <View style={{ marginTop: 8 }}>
            {mine.map((e, i) => (
              <Row key={e.id} title={e.description || title(e.category)} last={i === mine.length - 1}
                tag={title(e.status)} tagColor={STATUS_COLOR[e.status] ?? colors.textTertiary}
                sub={[`${title(e.category)} · ${day(e.date)}`, e.status === 'REJECTED' && e.rejectionReason].filter(Boolean).join('\n')}
                right={`LKR ${formatAmount(e.amount)}`} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
