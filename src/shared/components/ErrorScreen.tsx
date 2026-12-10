import React from 'react';
import { StyleSheet, View } from 'react-native';
import Button from './Button';
import { Notice } from './ui';
import { colors, gutter } from '../theme';

export default function ErrorScreen({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={styles.container}>
      <Notice mood="surprised" title="That didn't work" sub={message} height={140} />
      {onRetry && <Button title="Try again" onPress={onRetry} style={{ marginBottom: 14 }} />}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: gutter, backgroundColor: colors.background },
});
