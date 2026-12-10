import React, { useEffect, useRef } from 'react';
import { Modal, Pressable, StyleSheet } from 'react-native';
import Mascot from './Mascot';
import { Muted, Title } from './ui';
import { colors } from '../theme';

const SHOW_MS = 2200; // the parcel mascot takes 1.3 s to land

interface Props {
  visible: boolean;
  title: string;
  subtitle?: string;
  /** Called once: after a moment, on a tap, or on the back button. */
  onDone: () => void;
}

/** Full-screen confirmation for a finished delivery. */
export default function SuccessOverlay({ visible, title, subtitle, onDone }: Props) {
  const called = useRef(false);
  const latest = useRef(onDone);
  latest.current = onDone;

  const finish = () => {
    if (called.current) return;
    called.current = true;
    latest.current();
  };

  useEffect(() => {
    if (!visible) return;
    called.current = false;
    const timer = setTimeout(finish, SHOW_MS);
    return () => clearTimeout(timer);
  }, [visible]);

  return (
    <Modal visible={visible} transparent statusBarTranslucent animationType="fade" onRequestClose={finish}>
      <Pressable style={styles.screen} onPress={finish} accessibilityRole="alert" accessibilityLabel={title}>
        <Mascot mood="parcel" height={220} />
        <Title style={styles.title}>{title}</Title>
        {!!subtitle && <Muted>{subtitle}</Muted>}
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  title: { marginTop: 18 },
});
