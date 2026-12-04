import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { COLORS } from '../../theme/colors';

export const LoadingSkeleton: React.FC<{ label?: string; rows?: number }> = ({
  label = 'Loading live hotel data...',
}) => (
  <View style={styles.centerBox}>
    <ActivityIndicator size="large" color={COLORS.gold} />
    <Text style={styles.centerLabel}>{label}</Text>
  </View>
);

export const EmptyState: React.FC<{
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, subtitle, actionLabel, onAction }) => (
  <View style={styles.centerBox}>
    <Inbox size={32} color={COLORS.textMuted} />
    <Text style={styles.emptyTitle}>{title}</Text>
    {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    {actionLabel && onAction ? (
      <TouchableOpacity onPress={onAction} style={styles.retryBtn}>
        <Text style={styles.retryText}>{actionLabel}</Text>
      </TouchableOpacity>
    ) : null}
  </View>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({
  message,
  onRetry,
}) => (
  <View style={styles.centerBox}>
    <AlertCircle size={32} color={COLORS.rose} />
    <Text style={styles.emptyTitle}>Unable to load data</Text>
    <Text style={styles.emptySub}>{message}</Text>
    {onRetry && (
      <TouchableOpacity onPress={onRetry} style={styles.retryBtn}>
        <Text style={styles.retryText}>Retry</Text>
      </TouchableOpacity>
    )}
  </View>
);

export type KpiTone =
  | 'gold'
  | 'emerald'
  | 'success'
  | 'rose'
  | 'danger'
  | 'amber'
  | 'warning'
  | 'blue'
  | 'info'
  | 'neutral'
  | 'default';

export interface KpiTileItem {
  label: string;
  value: string;
  sub?: string;
  hint?: string;
  tone?: KpiTone;
  onPress?: () => void;
}

export const KpiRail: React.FC<{ items: KpiTileItem[] }> = ({ items }) => (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={styles.kpiRow}
    style={{ marginBottom: 12 }}
  >
    {items.map((item) => {
      const accent =
        item.tone === 'emerald' || item.tone === 'success'
          ? COLORS.emerald
          : item.tone === 'rose' || item.tone === 'danger'
          ? COLORS.rose
          : item.tone === 'amber' || item.tone === 'warning'
          ? COLORS.amber
          : item.tone === 'blue' || item.tone === 'info'
          ? COLORS.blue
          : item.tone === 'gold'
          ? COLORS.goldDark
          : COLORS.espresso;
      const subText = item.sub || item.hint;
      return (
        <TouchableOpacity
          key={item.label}
          activeOpacity={item.onPress ? 0.82 : 1}
          onPress={item.onPress}
          style={styles.kpiCard}
        >
          <Text style={styles.kpiLabel} numberOfLines={1}>
            {item.label}
          </Text>
          <Text
            style={[styles.kpiValue, { color: accent }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
          >
            {item.value}
          </Text>
          {subText ? (
            <Text style={styles.kpiSub} numberOfLines={1}>
              {subText}
            </Text>
          ) : null}
        </TouchableOpacity>
      );
    })}
  </ScrollView>
);

export const SectionCard: React.FC<{
  title?: string;
  rightNode?: React.ReactNode;
  right?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, rightNode, right, children }) => (
  <View style={styles.sectionCard}>
    {title ? (
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle} numberOfLines={1}>
          {title}
        </Text>
        {rightNode || right}
      </View>
    ) : null}
    {children}
  </View>
);

const styles = StyleSheet.create({
  centerBox: {
    paddingVertical: 34,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  centerLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textHeading,
    textAlign: 'center',
  },
  emptySub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: COLORS.espresso,
  },
  retryText: {
    fontSize: 12,
    fontWeight: '800',
    color: COLORS.goldBright,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    paddingVertical: 2,
    paddingRight: 4,
  },
  kpiCard: {
    width: 150,
    minHeight: 84,
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
    justifyContent: 'space-between',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '900',
    marginTop: 4,
  },
  kpiSub: {
    fontSize: 10.5,
    color: COLORS.textMuted,
    fontWeight: '600',
    marginTop: 3,
  },
  sectionCard: {
    backgroundColor: COLORS.card,
    borderRadius: 15,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textHeading,
    flex: 1,
  },
});
