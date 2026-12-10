import React from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from './Button';
import Mascot, { type Mood } from './Mascot';
import { Link, Muted, Title } from './ui';
import { colors, gutter } from '../theme';

interface Props {
  visible: boolean;
  title: string;
  message?: string;
  /** The label of the button that goes ahead. */
  action: string;
  /** Red, for something that signs out or throws work away. */
  danger?: boolean;
  loading?: boolean;
  /** The bee's face. It ponders a question unless told otherwise. */
  mood?: Mood;
  /** What the way out is called. */
  dismiss?: string;
  onConfirm: () => void;
  onClose: () => void;
}

/** The app's own "are you sure?", sliding up from the bottom in place of the system pop-up. */
export default function ConfirmSheet({ visible, title, message, action, danger, loading, mood = 'thinking', dismiss = 'Cancel', onConfirm, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <Mascot mood={mood} height={102} style={{ alignSelf: 'center', marginBottom: 8 }} />
        <Title size={24} style={styles.center}>{title}</Title>
        {!!message && <Muted style={[styles.center, { marginTop: 6 }]}>{message}</Muted>}
        <Button variant={danger ? 'danger' : 'primary'} title={action} onPress={onConfirm} loading={loading} style={{ marginTop: 20 }} />
        <Link title={dismiss} onPress={onClose} />
      </View>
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
