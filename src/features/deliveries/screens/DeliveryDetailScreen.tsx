import React, { useCallback, useState } from 'react';
import { Image, Linking, Modal, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '../../../core/api/client';
import type { DriverDelivery } from '../../../core/api/types';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import Mascot from '../../../shared/components/Mascot';
import SwipeToConfirm from '../../../shared/components/SwipeToConfirm';
import Touchable from '../../../shared/components/Touchable';
import TextField from '../../../shared/components/TextField';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Amount, Card, Chips, Link, Muted, Notice, Row, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { useKeyboardHeight } from '../../../shared/useKeyboardHeight';
import { formatAmount } from '../../../core/utils/helpers';
import { colors, fonts, gutter } from '../../../shared/theme';
import { useTrip } from '../../trips/TripContext';
import { onCredit, owedBy, statusOf } from '../../trips/summary';
import { splitAddress } from '../address';

const REASONS = ['Nobody home', 'Wrong address', 'Refused', 'Damaged', 'Other'].map((r) => ({ key: r, label: r }));

/** The phone's map app, at the pinned spot when there is one, else searching for the address. */
function mapUrl({ latitude, longitude, customer }: DriverDelivery): string {
  const pinned = latitude != null && longitude != null;
  const q = pinned ? `${latitude},${longitude}` : encodeURIComponent(customer.address);
  return Platform.OS === 'ios' ? `http://maps.apple.com/?q=${q}` : `geo:0,0?q=${q}`;
}

export default function DeliveryDetailScreen() {
  const { orderId } = useRoute<RouteProp<RootStackParamList, 'DeliveryDetail'>>().params;
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { refresh } = useTrip();
  const [delivery, setDelivery] = useState<DriverDelivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [reporting, setReporting] = useState(false);

  const fetchDetail = useCallback(async () => {
    try {
      const res = await api.get(`/driver/deliveries/${orderId}`);
      if (res.data?.data) setDelivery(res.data.data);
    } catch (err: any) {
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not load this delivery' });
    } finally {
      setLoading(false);
    }
  }, [orderId, toast]);

  // Also on return, e.g. after completing it, so the status and button are current.
  useFocusEffect(useCallback(() => { fetchDetail(); }, [fetchDetail]));

  async function setStatus(status: string, reason?: string) {
    await api.patch(`/driver/deliveries/${orderId}/status`, { status, reason });
    await Promise.all([fetchDetail(), refresh()]);
  }

  if (loading) return <LoadingScreen />;
  if (!delivery) {
    return <Screen back="Delivery"><Notice mood="calm" title="Delivery not found" /></Screen>;
  }

  const status = statusOf(delivery);
  const open = ['ASSIGNED', 'PICKED_UP', 'IN_TRANSIT'].includes(status);
  const { street, area } = splitAddress(delivery.customer.address, delivery.customer.district);
  const owed = owedBy(delivery);
  const credit = onCredit(delivery);
  const note = delivery.deliveryNotes?.trim();
  const proof = [delivery.photoUrl, delivery.signatureUrl].filter(Boolean) as string[];

  const launch = (url: string, failure: string) =>
    Linking.openURL(url).catch(() => toast.show({ type: 'error', title: failure }));

  async function pickUp() {
    try {
      await setStatus('PICKED_UP');
      haptics.confirm();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not update' });
    }
  }

  // Only this marks it "On the way": opening the map must not.
  async function start() {
    try {
      await setStatus('IN_TRANSIT');
      haptics.confirm();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not start' });
    }
  }

  async function fail(reason: string) {
    try {
      await setStatus('FAILED', reason);
      haptics.confirm();
      setReporting(false);
      navigation.goBack();
    } catch (err: any) {
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Could not report it' });
    }
  }

  // Pinned, so reporting a problem never scrolls out of reach on a long order.
  const footer = open ? (
    <>
      {status === 'ASSIGNED' && <SwipeToConfirm key="pick" label="Swipe: picked up" color={colors.primary} onConfirm={pickUp} />}
      {status === 'PICKED_UP' && <SwipeToConfirm key="start" label="Swipe: start delivery" color={colors.primary} onConfirm={start} />}
      {status === 'IN_TRANSIT' && <Button title="Complete delivery" icon="camera" onPress={() => navigation.navigate('DeliveryComplete', { orderId })} />}
      <Link title="Report a problem" onPress={() => setReporting(true)} />
    </>
  ) : null;

  return (
    <Screen back={delivery.orderInfo?.orderNumber ?? delivery.orderNumber} footer={footer}>
      <Title style={{ marginTop: 6 }}>{delivery.customer.name}</Title>
      <Text style={styles.street}>{street}</Text>
      {area !== street && <Muted style={{ fontSize: 18 }}>{area}</Muted>}

      <View style={styles.contact}>
        <Button variant="quiet" icon="navigate" title="Navigate" style={{ flex: 1 }}
          onPress={() => launch(mapUrl(delivery), "Couldn't open a map")} />
        <Button variant="quiet" icon="call" title="Call" style={{ flex: 1 }}
          onPress={() => launch(`tel:${delivery.customer.phone}`, "Couldn't open the phone")} />
      </View>

      {!!note && <Card><Muted>From the office</Muted><Text style={styles.note}>{note}</Text></Card>}

      {open && (credit
        ? <Card><Muted>On credit</Muted><Title size={26}>Nothing to collect</Title></Card>
        : owed > 0
        ? <Amount label="Collect cash" value={`LKR ${formatAmount(owed)}`} />
        : <Card tint="green"><Text style={styles.paid}>Already paid · nothing to collect</Text></Card>)}
      {status === 'DELIVERED' && <Card tint="green"><Text style={styles.paid}>Delivered</Text></Card>}
      {status.startsWith('FAILED') && (
        <Card tint="red">
          <Text style={styles.failed}>Delivery failed</Text>
          {!!delivery.deliveryFailureReason && <Text style={styles.note}>{delivery.deliveryFailureReason}</Text>}
        </Card>
      )}

      <View style={{ marginTop: 8 }}>
        {delivery.items.map((item, i) => (
          <Row key={i} title={`${item.quantity} × ${item.productName ?? item.name}`}
            // A picture to match against the box; combo lines and unphotographed products get a plain one.
            left={item.imageUrl
              ? <Image source={{ uri: item.imageUrl }} style={styles.product} />
              : <View style={[styles.product, styles.noPhoto]}><Ionicons name="cube-outline" size={24} color={colors.textTertiary} /></View>}
            sub={status === 'DELIVERED' ? 'Handed over' : 'Hand over'} last={i === delivery.items.length - 1} />
        ))}
      </View>

      {proof.map((url) => (
        <Touchable key={url} onPress={() => launch(url, "Couldn't open the file")}>
          <Image source={{ uri: url }} style={styles.proof} />
        </Touchable>
      ))}
      {!!delivery.driverNotes && <Card><Muted>Your note</Muted><Text style={styles.note}>{delivery.driverNotes}</Text></Card>}

      <ReportSheet visible={reporting} onClose={() => setReporting(false)} onSubmit={fail} />
    </Screen>
  );
}

function ReportSheet({ visible, onClose, onSubmit }: {
  visible: boolean; onClose: () => void; onSubmit: (reason: string) => Promise<void>;
}) {
  const insets = useSafeAreaInsets();
  const keyboard = useKeyboardHeight();
  const toast = useToast();
  const [reason, setReason] = useState<string | null>(null);
  const [other, setOther] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    const text = reason === 'Other' ? other.trim() : reason;
    if (!text) return toast.show({ type: 'error', title: 'Say what went wrong' });
    setBusy(true);
    await onSubmit(text);
    setBusy(false);
  }

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: (keyboard || insets.bottom) + 16 }]}>
        {!keyboard && <Mascot mood="thinking" height={102} style={{ alignSelf: 'center', marginBottom: 8 }} />}
        <Title size={24}>What went wrong?</Title>
        <View style={{ marginVertical: 16 }}>
          <Chips options={REASONS} value={reason} onChange={setReason} />
          {reason === 'Other' && (
            <TextField label="Tell the office" value={other} onChangeText={setOther} autoFocus />
          )}
        </View>
        <Button variant="danger" title="Mark as failed" onPress={submit} loading={busy} />
        <Link title="Cancel" onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  street: { fontFamily: fonts.body, fontSize: 18, color: colors.textPrimary, marginTop: 8 },
  contact: { flexDirection: 'row', gap: 12, marginTop: 20 },
  note: { fontFamily: fonts.body, fontSize: 15, color: colors.textPrimary, marginTop: 2 },
  paid: { fontFamily: fonts.medium, fontSize: 15, color: colors.success },
  failed: { fontFamily: fonts.medium, fontSize: 15, color: colors.danger },
  product: { width: 56, height: 56, borderRadius: 12, backgroundColor: colors.surface },
  noPhoto: { alignItems: 'center', justifyContent: 'center' },
  proof: { width: '100%', height: 130, borderRadius: 20, marginTop: 10, backgroundColor: colors.surface },
  overlay: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28,
    paddingHorizontal: gutter, paddingTop: 20, marginTop: -28,
  },
});
