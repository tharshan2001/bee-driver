import React from 'react';
import { ActivityIndicator, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Touchable from './Touchable';
import { colors, fonts, radius } from '../theme';

interface Props {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  /** quiet: grey, for a second choice. danger: red, for reporting a failure. */
  variant?: 'primary' | 'quiet' | 'danger';
  style?: StyleProp<ViewStyle>;
}

/** The app's one button. */
export default function Button({ title, onPress, loading, disabled, icon, variant = 'primary', style }: Props) {
  const ink = variant === 'danger' ? '#FFFFFF' : colors.textPrimary;
  return (
    <Touchable style={[styles.button, styles[variant], (loading || disabled) && styles.busy, style]}
      onPress={onPress} disabled={loading || disabled} accessibilityRole="button" accessibilityLabel={title}>
      {loading ? <ActivityIndicator color={ink} /> : (
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={20} color={ink} />}
          <Text style={[styles.text, { color: ink }]}>{title}</Text>
        </View>
      )}
    </Touchable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 56, borderRadius: radius, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  primary: { backgroundColor: colors.primary },
  quiet: { backgroundColor: colors.surface },
  danger: { backgroundColor: colors.danger },
  busy: { opacity: 0.6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  text: { fontFamily: fonts.medium, fontSize: 16 },
});
