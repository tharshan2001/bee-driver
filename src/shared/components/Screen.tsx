import React from 'react';
import { RefreshControlProps, ScrollView, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Touchable from './Touchable';
import { useKeyboardHeight } from '../useKeyboardHeight';
import { colors, fonts, gutter, type } from '../theme';

interface Props {
  children: React.ReactNode;
  /** Shows a back arrow with this label. */
  back?: string;
  /** Pinned at the top; only what is under it scrolls. */
  header?: React.ReactNode;
  /** Pinned at the bottom, always in reach. */
  footer?: React.ReactNode;
  /** A tab screen: the floating menu is below it and already clears the system area. */
  tab?: boolean;
  scroll?: boolean;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Every screen: a back row, scrolling content, and the main action pinned underneath. */
export default function Screen({ children, back, header, footer, tab, scroll = true, refreshControl, contentStyle }: Props) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  // The app draws behind the keyboard, so make room for it ourselves.
  const keyboard = useKeyboardHeight();
  const bottom = keyboard || (tab ? 0 : insets.bottom);

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: bottom }]}>
      {back !== undefined && (
        <Touchable style={styles.back} onPress={() => navigation.goBack()} accessibilityRole="button" accessibilityLabel="Back">
          <Ionicons name="chevron-back" size={22} color={colors.textPrimary} />
          <Text style={styles.backText}>{back}</Text>
        </Touchable>
      )}
      {header ? <View style={styles.header}>{header}</View> : null}
      {scroll ? (
        <ScrollView style={styles.screen} contentContainerStyle={[styles.content, !!header && styles.under, contentStyle]}
          refreshControl={refreshControl} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.screen, styles.content, contentStyle]}>{children}</View>
      )}
      {footer ? <View style={styles.footer}>{footer}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  back: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 52, paddingHorizontal: gutter - 4, alignSelf: 'flex-start' },
  backText: { fontFamily: fonts.title, ...type.title, color: colors.textPrimary },
  content: { flexGrow: 1, paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 12 },
  header: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 4 },
  under: { paddingTop: 0 },
  footer: { paddingHorizontal: gutter, paddingTop: 12, paddingBottom: 14 },
});
