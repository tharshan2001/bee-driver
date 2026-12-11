import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Touchable from '../../../shared/components/Touchable';
import { colors, fonts, radius, figures } from '../../../shared/theme';
import type { RootStackNav } from '../../../navigation/types';
import { useAgent } from '../AgentContext';
import { lkr } from '../format';

export default function CartBar() {
  const navigation = useNavigation<RootStackNav>();
  const { count, total } = useAgent();
  if (count === 0) return null;
  return (
    <Touchable style={styles.bar} onPress={() => navigation.navigate('Cart')} accessibilityRole="button">
      <Text style={styles.text}>View cart · {count}</Text>
      <Text style={styles.text}>{lkr(total)}</Text>
    </Touchable>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 56,
    borderRadius: radius, backgroundColor: colors.primary, paddingHorizontal: 20,
  },
  text: { fontFamily: fonts.medium, fontSize: 16, ...figures, color: colors.textPrimary },
});
