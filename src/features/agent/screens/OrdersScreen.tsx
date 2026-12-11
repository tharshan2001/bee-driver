import React, { useState } from 'react';
import { RefreshControl, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Touchable from '../../../shared/components/Touchable';
import ErrorScreen from '../../../shared/components/ErrorScreen';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import TextField from '../../../shared/components/TextField';
import { Link, Muted, Notice, Title } from '../../../shared/components/ui';
import { formatDate } from '../../../core/utils/helpers';
import { colors, fonts, type, figures } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { fetchOrders } from '../api';
import { lkr, stageOf } from '../format';
import { Pill, useLoad } from '../parts';

const STEP = 30;

export default function OrdersScreen() {
  const navigation = useNavigation<RootStackNav>();
  const { data, error, refreshing, refresh, reload } = useLoad(fetchOrders);
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(STEP);

  if (!data) return error ? <ErrorScreen message={error} onRetry={reload} /> : <LoadingScreen />;

  const words = search.trim().toLowerCase();
  const found = data.filter((o) => `${o.customerName ?? ''} ${o.orderNumber} ${o.customerPhone ?? ''}`.toLowerCase().includes(words));

  return (
    <Screen tab refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}>
      <Title style={{ marginBottom: 4 }}>Orders</Title>
      {data.length === 0 && <Notice mood="calm" title="No orders yet" sub="Orders you place show here." />}
      {data.length > 0 && <TextField label="Name, phone or order number" value={search} onChangeText={setSearch} />}
      {data.length > 0 && found.length === 0 && <Muted style={{ marginTop: 12 }}>No orders found.</Muted>}
      {found.slice(0, shown).map((o) => (
        <Touchable key={o.id} style={styles.row} onPress={() => navigation.navigate('AgentOrder', { orderId: o.id })}
          accessibilityRole="button">
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{o.customerName || 'Walk-in'}</Text>
            <Muted style={[type.caption, figures]}>{formatDate(o.createdAt)} · {lkr(o.totalAmount)}</Muted>
            <Muted style={[type.caption, figures]}>{o.orderNumber}</Muted>
          </View>
          <Pill stage={stageOf(o)} />
        </Touchable>
      ))}
      {found.length > shown && <Link title="Show more" onPress={() => setShown((n) => n + STEP)} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 76, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.separator },
  name: { fontFamily: fonts.medium, ...type.body, color: colors.textPrimary },
});
