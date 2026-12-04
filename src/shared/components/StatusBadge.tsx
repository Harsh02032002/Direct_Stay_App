import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../theme/colors';

type Tone = 'emerald' | 'rose' | 'amber' | 'blue' | 'indigo' | 'gold' | 'neutral';

export function resolveStatusTone(status?: string): Tone {
  const s = String(status || '').toLowerCase();
  if (
    s.includes('paid') ||
    s.includes('avail') ||
    s.includes('clean') ||
    s.includes('active') ||
    s.includes('approved') ||
    s.includes('served') ||
    s.includes('completed') ||
    s.includes('present') ||
    s.includes('confirmed')
  ) {
    return 'emerald';
  }
  if (
    s.includes('occup') ||
    s.includes('cancel') ||
    s.includes('unpaid') ||
    s.includes('due') ||
    s.includes('absent') ||
    s.includes('expired') ||
    s.includes('no show') ||
    s.includes('credit') ||
    s.includes('superseded')
  ) {
    return 'rose';
  }
  if (
    s.includes('dirty') ||
    s.includes('pending') ||
    s.includes('partial') ||
    s.includes('prepar') ||
    s.includes('half')
  ) {
    return 'amber';
  }
  if (s.includes('reserv') || s.includes('checked in') || s.includes('in-house') || s.includes('ready')) {
    return 'blue';
  }
  if (s.includes('inspect') || s.includes('gst')) {
    return 'indigo';
  }
  if (s.includes('vip') || s.includes('gold')) {
    return 'gold';
  }
  return 'neutral';
}

const PALETTES: Record<Tone, { bg: string; text: string; border: string }> = {
  emerald: { bg: COLORS.emeraldSoft, text: COLORS.emerald, border: COLORS.emeraldBorder },
  rose: { bg: COLORS.roseSoft, text: COLORS.rose, border: COLORS.roseBorder },
  amber: { bg: COLORS.amberSoft, text: COLORS.amber, border: COLORS.amberBorder },
  blue: { bg: COLORS.blueSoft, text: COLORS.blue, border: COLORS.blueBorder },
  indigo: { bg: COLORS.indigoSoft, text: COLORS.indigo, border: COLORS.indigoBorder },
  gold: { bg: COLORS.goldSoft, text: COLORS.goldDark, border: COLORS.goldBorder },
  neutral: { bg: '#F1F5F9', text: COLORS.textSecondary, border: COLORS.border },
};

export const StatusBadge: React.FC<{ label: string; tone?: Tone }> = ({ label, tone }) => {
  const palette = PALETTES[tone || resolveStatusTone(label)];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[styles.text, { color: palette.text }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: 10.5,
    fontWeight: '800',
  },
});
