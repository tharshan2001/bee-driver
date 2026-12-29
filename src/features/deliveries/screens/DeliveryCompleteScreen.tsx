import React, { useRef, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import SignatureScreen, { type SignatureViewRef } from 'react-native-signature-canvas';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import api from '../../../core/api/client';
import type { DriverDelivery } from '../../../core/api/types';
import type { RootStackNav, RootStackParamList } from '../../../navigation/types';
import Screen from '../../../shared/components/Screen';
import Button from '../../../shared/components/Button';
import Touchable from '../../../shared/components/Touchable';
import TextField from '../../../shared/components/TextField';
import SuccessOverlay from '../../../shared/components/SuccessOverlay';
import LoadingScreen from '../../../shared/components/LoadingScreen';
import { Card, Link, Muted, Notice, Title } from '../../../shared/components/ui';
import { useToast } from '../../../shared/context/ToastContext';
import { haptics } from '../../../shared/haptics';
import { formatAmount } from '../../../core/utils/helpers';
import { shrinkPhoto, UPLOAD_TIMEOUT_MS } from '../../../core/utils/photo';
import { colors, fonts, radius } from '../../../shared/theme';
import { useTrip } from '../../trips/TripContext';
import { onCredit, owedBy, plural, summarise } from '../../trips/summary';
import { handoverPosition } from '../position';

/**
 * The pad measures itself once, sometimes before Android has given it a size, and then nothing drawn on it shows.
 * So measure again when the size changes, unless something is already signed on a pad that works.
 */
const KEEP_PAD_SIZED = `(function () {
  function fit() { if (!canvas.width || !canvas.height || signaturePad.isEmpty()) resizeCanvas(); }
  window.addEventListener('resize', fit);
  fit();
})(); true;`;

/** Proof of delivery: a photo, then a signature. */
export default function DeliveryCompleteScreen() {
  const { orderId } = useRoute<RouteProp<RootStackParamList, 'DeliveryComplete'>>().params;
  const navigation = useNavigation<RootStackNav>();
  const toast = useToast();
  const { deliveries, refresh } = useTrip();
  const [delivery, setDelivery] = useState<DriverDelivery | null>(null);
  const [loading, setLoading] = useState(true);
  const [photo, setPhoto] = useState<string | null>(null);
  const [signing, setSigning] = useState(false);
  const [note, setNote] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const [payingNow, setPayingNow] = useState(false);
  const [cash, setCash] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const pad = useRef<SignatureViewRef>(null);

  useFocusEffect(React.useCallback(() => {
    api.get(`/driver/deliveries/${orderId}`)
      .then((res) => setDelivery(res.data?.data ?? null))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [orderId]));

  async function capture(from: 'camera' | 'gallery') {
    if (from === 'camera') {
      const { granted } = await ImagePicker.requestCameraPermissionsAsync();
      if (!granted) return toast.show({ type: 'error', title: 'Allow the camera to take the photo' });
    }
    const pick = from === 'camera' ? ImagePicker.launchCameraAsync : ImagePicker.launchImageLibraryAsync;
    const result = await pick({ quality: 1 });
    if (!result.canceled && result.assets[0]) {
      setPhoto(await shrinkPhoto(result.assets[0]));
      setSigning(true);
    }
  }

  function finished() {
    haptics.success();
    setLeft(summarise(deliveries).left.filter((d) => d.orderId !== orderId).length);
    refresh();
  }

  /** The answer can be lost on a bad line after the server saved the delivery. */
  async function alreadySaved() {
    try {
      const res = await api.get(`/driver/deliveries/${orderId}`);
      return res.data?.data?.status === 'DELIVERED';
    } catch {
      return false;
    }
  }

  const owed = delivery ? owedBy(delivery) : 0;
  const credit = !!delivery && onCredit(delivery);
  // A comma only marks thousands: 3,50 is not 350.
  const typed = payingNow ? cash.trim().replace(/,(?=\d{3}(\D|$))/g, '') : '';
  const received = Number(typed || 0);
  const cashError = typed && !/^\d+(\.\d{1,2})?$/.test(typed) ? 'Enter an amount, like 300'
    : received > owed ? `They owe only LKR ${formatAmount(owed)}` : undefined;

  function deliver() {
    if (cashError) return toast.show({ type: 'error', title: cashError });
    pad.current?.readSignature();
  }

  async function submit(signature: string) {
    // What a pad without a size gives back.
    if (signature === 'data:,') return toast.show({ type: 'error', title: 'The signature did not come through. Ask them to sign again' });
    setSubmitting(true);
    try {
      const form = new FormData();
      form.append('photo', { uri: photo, type: 'image/jpeg', name: 'delivery_photo.jpg' } as any);
      form.append('signature', { uri: signature, type: 'image/png', name: 'signature.png' } as any);
      if (note.trim()) form.append('driverNotes', note.trim());
      if (received > 0) form.append('cashReceived', String(received));
      const at = await handoverPosition();
      if (at) {
        form.append('latitude', String(at.latitude));
        form.append('longitude', String(at.longitude));
        if (at.accuracy != null) form.append('accuracy', String(at.accuracy));
      }
      await api.post(`/driver/deliveries/${orderId}/complete`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: UPLOAD_TIMEOUT_MS,
      });
      finished();
    } catch (err: any) {
      if (await alreadySaved()) return finished();
      haptics.error();
      toast.show({ type: 'error', title: err?.response?.data?.message || 'Not sent. Check your signal and try again' });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <LoadingScreen />;
  if (!delivery) return <Screen back="Photo"><Notice mood="calm" title="Delivery not found" /></Screen>;

  const done = (
    <SuccessOverlay visible={left !== null} title="Delivered"
      subtitle={left ? `${plural(left, 'delivery')} to go` : 'That was the last one'}
      onDone={() => navigation.popTo('MainTabs', { screen: 'Trip' } as never)} />
  );

  if (!signing) {
    return (
      <Screen back="Photo" scroll={false}
        footer={<Button title="Take photo" icon="camera" onPress={() => capture('camera')} />}>
        <Muted>Photograph the items.</Muted>
        <View style={styles.photoArea}>
          {photo
            ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} />
            : <Ionicons name="camera" size={48} color={colors.textPrimary} />}
        </View>
        <Link title="Choose from gallery" onPress={() => capture('gallery')} />
        {photo && <Link title="Use this photo" onPress={() => setSigning(true)} />}
        {done}
      </Screen>
    );
  }

  return (
    <Screen back="Signature" scroll={false}
      footer={<Button title="Delivered" icon="checkmark" loading={submitting} onPress={deliver} />}>
      {credit ? (payingNow ? (
        <View>
          <TextField label="Cash received" value={cash} onChangeText={setCash} keyboardType="decimal-pad"
            autoFocus error={cashError} containerStyle={styles.cashField} />
          {!cashError && <Muted style={styles.owes}>Owes LKR {formatAmount(owed)}</Muted>}
        </View>
      ) : (
        <>
          <Card style={styles.cashCard}>
            <Muted>On credit</Muted>
            <Title size={26}>Nothing to collect</Title>
          </Card>
          <Link title="Customer is paying now" onPress={() => setPayingNow(true)} />
        </>
      )) : owed > 0 ? (
        <Card tint="yellow" style={styles.cashCard}>
          <Muted>Collect before signing</Muted>
          <Title>LKR {formatAmount(owed)}</Title>
        </Card>
      ) : (
        <Card tint="green" style={styles.cashCard}>
          <Text style={styles.paid}>Already paid</Text>
          <Title size={26} style={{ color: colors.success }}>Nothing to collect</Title>
        </Card>
      )}
      <View style={styles.signHeader}>
        <Muted>Ask the customer to sign here</Muted>
        <Touchable onPress={() => pad.current?.clearSignature()} accessibilityRole="button" hitSlop={12}>
          <Text style={styles.clear}>Clear</Text>
        </Touchable>
      </View>
      <View style={styles.pad}>
        <SignatureScreen
          ref={pad}
          onOK={submit}
          webviewProps={{ injectedJavaScript: KEEP_PAD_SIZED }}
          onEmpty={() => toast.show({ type: 'error', title: 'A signature is needed' })}
          webStyle={`.m-signature-pad{box-shadow:none;border:0;margin:0;width:100%;height:100%}
            .m-signature-pad--body{border:0}.m-signature-pad--footer{display:none}body,html{width:100%;height:100%}`}
        />
      </View>
      {addingNote
        ? <TextField label="Note for the office" value={note} onChangeText={setNote} autoFocus />
        : <Link title={note ? `Note: ${note}` : 'Add a note'} onPress={() => setAddingNote(true)} />}
      <Link title="Retake photo" onPress={() => setSigning(false)} />
      {done}
    </Screen>
  );
}

const styles = StyleSheet.create({
  photoArea: {
    flex: 1, marginTop: 14, borderRadius: radius, overflow: 'hidden',
    backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center',
  },
  cashCard: { marginTop: 0 },
  cashField: { marginTop: -16 },
  owes: { marginTop: 6 },
  paid: { fontFamily: fonts.medium, fontSize: 15, color: colors.success },
  signHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18, marginBottom: 8 },
  clear: { fontFamily: fonts.medium, fontSize: 14, color: colors.primaryText },
  pad: { flex: 1, minHeight: 160, borderRadius: radius, overflow: 'hidden', borderWidth: 1.5, borderColor: colors.separator },
});
