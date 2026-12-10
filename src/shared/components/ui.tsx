/** The small pieces screens are made of. */
import React from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Touchable from './Touchable';
import Mascot, { Mood } from './Mascot';
import { colors, fonts, radius } from '../theme';

export function Title({ children, size = 32, style }: { children: React.ReactNode; size?: number; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.title, { fontSize: size, lineHeight: Math.round(size * 1.15) }, style]}>{children}</Text>;
}

export function Muted({ children, style }: { children: React.ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[styles.muted, style]}>{children}</Text>;
}

export function Card({ children, tint, onPress, style }: {
  children: React.ReactNode; tint?: 'yellow' | 'green' | 'red'; onPress?: () => void; style?: StyleProp<ViewStyle>;
}) {
  const bg = tint === 'yellow' ? colors.primaryTint : tint === 'green' ? colors.successTint
    : tint === 'red' ? colors.dangerTint : colors.surface;
  const body = [styles.card, { backgroundColor: bg }, style];
  if (!onPress) return <View style={body}>{children}</View>;
  return <Touchable style={body} onPress={onPress} accessibilityRole="button">{children}</Touchable>;
}

/** A labelled number worth reading at arm's length. */
export function Amount({ label, value, tint, size = 38 }: { label: string; value: string; tint?: 'yellow' | 'green'; size?: number }) {
  return (
    <Card tint={tint}>
      <Muted>{label}</Muted>
      <Text style={[styles.title, { fontSize: size }]} adjustsFontSizeToFit numberOfLines={1}>{value}</Text>
    </Card>
  );
}

export function Tiles({ items }: { items: { value: string; label: string }[] }) {
  return (
    <View style={styles.tiles}>
      {items.map((t) => (
        <View key={t.label} style={styles.tile}>
          <Text style={[styles.title, { fontSize: 24 }]} numberOfLines={1} adjustsFontSizeToFit>{t.value}</Text>
          <Muted style={{ fontSize: 13 }}>{t.label}</Muted>
        </View>
      ))}
    </View>
  );
}

export function Row({ title, sub, right, left, tag, onPress, last, danger, quiet, tagColor, bold }: {
  title: string; sub?: string; right?: string; left?: React.ReactNode; tag?: string;
  onPress?: () => void; last?: boolean; danger?: boolean; tagColor?: string; bold?: boolean;
  /** The right-hand text needs no action, so it steps back. */
  quiet?: boolean;
}) {
  const body = (
    <>
      {left}
      <View style={{ flex: 1 }}>
        <View style={styles.rowTitleLine}>
          <Text style={[styles.rowTitle, bold && { fontFamily: fonts.title, fontSize: 16 }, danger && { color: colors.danger }]}>{title}</Text>
          {!!tag && <Text style={[styles.tag, !!tagColor && [styles.plainTag, { color: tagColor }]]}>{tag}</Text>}
        </View>
        {!!sub && <Muted style={{ fontSize: 13 }}>{sub}</Muted>}
      </View>
      {!!right && (quiet ? <Muted>{right}</Muted> : <Text style={[styles.title, { fontSize: 17 }]}>{right}</Text>)}
    </>
  );
  const style = [styles.row, last && { borderBottomWidth: 0 }];
  if (!onPress) return <View style={style}>{body}</View>;
  return <Touchable style={style} onPress={onPress} accessibilityRole="button">{body}</Touchable>;
}

/** Progress in equal pieces. Past 12 it becomes one bar. */
export function Segments({ done, total, track = '#FFFFFF' }: { done: number; total: number; track?: string }) {
  const parts = Math.max(1, total);
  return (
    <View style={styles.segments} accessible accessibilityLabel={`${done} of ${total} done`}>
      {parts > 12 ? (
        <View style={[styles.segment, { backgroundColor: track, flexDirection: 'row' }]}>
          <View style={[styles.segment, { flex: done, backgroundColor: colors.primary }]} />
          <View style={{ flex: parts - done }} />
        </View>
      ) : Array.from({ length: parts }, (_, i) => (
        <View key={i} style={[styles.segment, { backgroundColor: i < done ? colors.primary : track }]} />
      ))}
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: { key: T; label: string }[]; value: T | null; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((o) => (
        <Touchable key={o.key} style={[styles.chip, value === o.key && styles.chipOn]} onPress={() => onChange(o.key)}
          accessibilityRole="tab" accessibilityState={{ selected: value === o.key }}>
          <Text style={[styles.chipText, value === o.key && { fontFamily: fonts.medium }]}>{o.label}</Text>
        </Touchable>
      ))}
    </View>
  );
}

/** The mascot, a headline and a line under it, in the middle of the screen. */
export function Notice({ mood, title, sub, height = 170 }: { mood: Mood; title: string; sub?: string; height?: number }) {
  return (
    <View style={styles.notice}>
      <Mascot mood={mood} height={height} style={{ marginBottom: 14 }} />
      {!!title && <Title style={styles.center}>{title}</Title>}
      {!!sub && <Muted style={[styles.center, { marginTop: 6 }]}>{sub}</Muted>}
    </View>
  );
}

export function Link({ title, onPress, icon, iconAfter }: {
  title: string; onPress: () => void; icon?: keyof typeof Ionicons.glyphMap;
  /** Put the icon after the words, as for an arrow onward. */
  iconAfter?: boolean;
}) {
  const mark = icon && <Ionicons name={icon} size={18} color={colors.primaryText} />;
  return (
    <Touchable style={styles.link} onPress={onPress} accessibilityRole="button">
      {!iconAfter && mark}
      <Text style={styles.linkText}>{title}</Text>
      {iconAfter && mark}
    </Touchable>
  );
}

export function Avatar({ initials }: { initials: string }) {
  return (
    <View style={styles.avatar}>
      <Text style={[styles.title, { fontSize: 22, color: colors.primaryText }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontFamily: fonts.title, color: colors.textPrimary, letterSpacing: -0.4 },
  muted: { fontFamily: fonts.body, fontSize: 15, color: colors.textTertiary },
  card: { borderRadius: radius, padding: 20, marginTop: 14 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 10 },
  tile: { flex: 1, backgroundColor: colors.surface, borderRadius: radius, paddingVertical: 14, paddingHorizontal: 16 },
  row: {
    flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 68, paddingVertical: 13,
    borderBottomWidth: 1, borderBottomColor: colors.separator,
  },
  rowTitleLine: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  rowTitle: { fontFamily: fonts.medium, fontSize: 15, color: colors.textPrimary },
  tag: {
    fontFamily: fonts.body, fontSize: 12, color: colors.textPrimary, backgroundColor: colors.primaryTint,
    borderRadius: 10, paddingHorizontal: 9, paddingVertical: 2, overflow: 'hidden',
  },
  /** A coloured tag is just the word, with nothing behind it. */
  plainTag: { backgroundColor: 'transparent', paddingHorizontal: 0 },
  segments: { flexDirection: 'row', gap: 5 },
  segment: { flex: 1, height: 6, borderRadius: 3 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 16, borderRadius: radius, backgroundColor: colors.surface },
  chipOn: { backgroundColor: colors.primaryTint },
  chipText: { fontFamily: fonts.body, fontSize: 14, color: colors.textPrimary },
  notice: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  center: { textAlign: 'center' },
  link: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48 },
  linkText: { fontFamily: fonts.medium, fontSize: 15, color: colors.primaryText },
  avatar: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.primaryTint, alignItems: 'center', justifyContent: 'center' },
});
