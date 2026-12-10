import React, { useCallback, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import api from '../../../core/api/client';
import type { Expense } from '../../../core/api/types';
import type { RootStackNav } from '../../../navigation/types';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import { Amount, Notice, Row } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { formatAmount, formatDate } from '../../../core/utils/helpers';

const title = (v: string) => v.charAt(0) + v.slice(1).toLowerCase().replace(/_/g, ' ');

export default function ExpensesScreen() {
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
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

  const waiting = (data ?? []).filter((e) => e.status === 'PENDING').reduce((sum, e) => sum + e.amount, 0);

  return (
    <Screen back="Expenses"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
      footer={<Button title="Add expense" icon="add" onPress={() => navigation.navigate('CreateExpense')} />}>
      {data && data.length === 0 && <Notice mood="calm" title="No expenses yet" />}
      {data && data.length > 0 && (
        <>
          <Amount tint="yellow" size={34} label="Waiting for approval" value={`LKR ${formatAmount(waiting)}`} />
          <View style={{ marginTop: 8 }}>
            {data.map((e, i) => (
              <Row key={e.id} title={e.description || title(e.category)} last={i === data.length - 1}
                sub={`${title(e.category)} · ${formatDate(e.date)} · ${title(e.status)}`}
                danger={e.status === 'REJECTED'} right={formatAmount(e.amount)} />
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}
