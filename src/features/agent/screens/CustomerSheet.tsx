import React, { useRef } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../../../shared/components/Button';
import { Muted, Title } from '../../../shared/components/ui';
import { colors, gutter, type } from '../../../shared/theme';
import type { Customer } from '../api';

interface Props {
  customer: Customer | null;
  onOrder: (c: Customer) => void;
  onCall: (c: Customer) => void;
  onClose: () => void;
}

/** What can be done with a customer. */
export default function CustomerSheet({ customer, onOrder, onCall, onClose }: Props) {
  const insets = useSafeAreaInsets();
  // Kept so the sheet has its words while it slides away.
  const last = useRef<Customer | null>(null);
  if (customer) last.current = customer;
  const who = last.current;

  return (
    <Modal visible={!!customer} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close" />
      {who && (
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <Title size={type.title.fontSize} style={styles.center}>{who.firstName} {who.lastName}</Title>
          <Muted style={styles.center}>{who.phoneNumber}</Muted>
          <Button title="New order" onPress={() => onOrder(who)} style={{ marginTop: 20 }} />
          <Button variant="quiet" icon="call-outline" title="Call" onPress={() => onCall(who)} style={{ marginTop: 10 }} />
        </View>
      )}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: gutter, paddingTop: 20, marginTop: -28,
  },
  center: { textAlign: 'center' },
});
