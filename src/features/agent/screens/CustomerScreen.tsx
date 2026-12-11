import React, { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { useIsFocused, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import TextField from '../../../shared/components/TextField';
import { useToast } from '../../../shared/context/ToastContext';
import CustomerSheet from './CustomerSheet';
import { Muted, Row } from '../../../shared/components/ui';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import { fetchCustomers, type Customer } from '../api';

/** Choosing who an order is for, or just looking through the agent's customers. */
export default function CustomerScreen() {
  const { name } = useRoute<RouteProp<RootStackParamList, 'PickCustomer' | 'Customers'>>();
  const picking = name === 'PickCustomer';
  const navigation = useNavigation<RootStackNav>();
  const { setCustomer } = useAgent();
  const toast = useToast();
  // Asks again on coming back, so that a customer just added is there.
  const focused = useIsFocused();
  const [open, setOpen] = useState<Customer | null>(null);
  const [search, setSearch] = useState('');
  const [list, setList] = useState<Customer[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let current = true;
    // A moment's pause, so typing a name does not ask the server for every letter.
    const timer = setTimeout(() => {
      fetchCustomers(search.trim())
        .then((found) => { if (current) { setList(found); setError(''); } })
        .catch((err) => { if (current) setError(err?.response?.data?.message || 'Could not load customers'); });
    }, 300);
    return () => { current = false; clearTimeout(timer); };
  }, [search, focused]);

  function pick(customer: Customer) {
    setCustomer(customer);
    navigation.navigate('ReviewOrder');
  }

  function call(customer: Customer) {
    setOpen(null);
    Linking.openURL(`tel:${customer.phoneNumber}`)
      .catch(() => toast.show({ type: 'error', title: 'Could not open the phone' }));
  }

  /** Remembered for the cart, so the customer is not asked for twice. */
  function startOrder(customer: Customer) {
    setOpen(null);
    setCustomer(customer);
    navigation.popTo('MainTabs', { screen: 'Shop' });
    toast.show({ type: 'info', title: `Ordering for ${customer.firstName} ${customer.lastName}` });
  }

  return (
    <Screen back={picking ? 'Who is it for?' : 'My customers'}
      footer={<Button variant="quiet" icon="add" title="New customer" onPress={() => navigation.navigate('NewCustomer', { browsing: !picking })} />}>
      <TextField label="Name or phone number" value={search} onChangeText={setSearch} />
      {!!error && <Muted style={{ marginTop: 12 }}>{error}</Muted>}
      {!error && list?.length === 0 && <Muted style={{ marginTop: 12 }}>No customers found.</Muted>}
      {list?.map((c, i) => (
        <Row key={c.id} title={`${c.firstName} ${c.lastName}`} last={i === list.length - 1}
          sub={[c.phoneNumber, c.address?.city].filter(Boolean).join(' · ')}
          onPress={() => (picking ? pick(c) : setOpen(c))} />
      ))}
      <CustomerSheet customer={open} onOrder={startOrder} onCall={call} onClose={() => setOpen(null)} />
    </Screen>
  );
}
