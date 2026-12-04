import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { COLORS } from '../../theme/colors';
import { StatusBadge } from './StatusBadge';

export interface RecordAction {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'gold' | 'dark' | 'danger' | 'outline';
  disabled?: boolean;
}

export interface RecordCardProps {
  title: string;
  subtitle?: string;
  badge?: string;
  status?: string;
  amount?: string;
  metaRows?: Array<{ label: string; value: string }>;
  details?: Array<{ label: string; value: string }>;
  expandedRows?: Array<{ label: string; value: string }>;
  actions?: RecordAction[];
}

export const RecordCard: React.FC<RecordCardProps> = ({
  title,
  subtitle,
  badge,
  status,
  amount,
  metaRows = [],
  details = [],
  expandedRows = [],
  actions = [],
}) => {
  const [expanded, setExpanded] = useState(false);
  const displayBadge = badge || status;
  const rows = metaRows.length > 0 ? metaRows : details;

  return (
    <View style={styles.card}>
      <TouchableOpacity
        activeOpacity={expandedRows.length > 0 ? 0.8 : 1}
        onPress={() => expandedRows.length > 0 && setExpanded((p) => !p)}
        style={styles.headerRow}
      >
        <View style={{ flex: 1, marginRight: 8 }}>
          <Text style={styles.title} numberOfLines={2}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={3}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {amount ? <Text style={styles.amount}>{amount}</Text> : null}
          {displayBadge ? <StatusBadge label={displayBadge} /> : null}
        </View>
      </TouchableOpacity>

      {rows.length > 0 && (
        <View style={styles.metaGrid}>
          {rows.map((row, idx) => (
            <View key={`${row.label}-${idx}`} style={styles.metaCell}>
              <Text style={styles.metaLabel}>{row.label}</Text>
              <Text style={styles.metaValue} numberOfLines={2}>
                {row.value}
              </Text>
            </View>
          ))}
        </View>
      )}

      {expanded && expandedRows.length > 0 && (
        <View style={styles.expandedBox}>
          {expandedRows.map((row, idx) => (
            <View key={`${row.label}-${idx}`} style={styles.expandedRow}>
              <Text style={styles.expandedLabel}>{row.label}</Text>
              <Text style={styles.expandedValue}>{row.value}</Text>
            </View>
          ))}
        </View>
      )}

      {(actions.length > 0 || expandedRows.length > 0) && (
        <View style={styles.footerRow}>
          <View style={styles.actionsWrap}>
            {actions.map((act) => (
              <TouchableOpacity
                key={act.label}
                disabled={act.disabled}
                onPress={act.onPress}
                style={[
                  styles.actionBtn,
                  act.variant === 'primary' && styles.btnGold,
                  act.variant === 'gold' && styles.btnGold,
                  act.variant === 'dark' && styles.btnPrimary,
                  act.variant === 'danger' && styles.btnDanger,
                  act.disabled && { opacity: 0.5 },
                ]}
              >
                <Text
                  style={[
                    styles.actionText,
                    (act.variant === 'primary' || act.variant === 'gold') && { color: COLORS.espresso },
                    act.variant === 'dark' && { color: COLORS.goldBright },
                    act.variant === 'danger' && { color: COLORS.rose },
                  ]}
                >
                  {act.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          {expandedRows.length > 0 && (
            <TouchableOpacity
              onPress={() => setExpanded((p) => !p)}
              style={styles.expandToggle}
            >
              {expanded ? (
                <ChevronUp size={15} color={COLORS.textSecondary} />
              ) : (
                <ChevronDown size={15} color={COLORS.textSecondary} />
              )}
            </TouchableOpacity>
          )}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    padding: 13,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  title: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.textHeading,
  },
  subtitle: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  amount: {
    fontSize: 14.5,
    fontWeight: '900',
    color: COLORS.espresso,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
  },
  metaCell: {
    minWidth: '45%',
    flex: 1,
  },
  metaLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
  },
  metaValue: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  expandedBox: {
    backgroundColor: COLORS.bg,
    borderRadius: 10,
    padding: 10,
    gap: 5,
  },
  expandedRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  expandedLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  expandedValue: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flexShrink: 1,
    textAlign: 'right',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    gap: 6,
  },
  actionsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    flex: 1,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.bg,
  },
  btnPrimary: {
    backgroundColor: COLORS.espresso,
    borderColor: COLORS.espresso,
  },
  btnGold: {
    backgroundColor: COLORS.gold,
    borderColor: COLORS.goldDark,
  },
  btnDanger: {
    backgroundColor: COLORS.roseSoft,
    borderColor: COLORS.roseBorder,
  },
  actionText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  expandToggle: {
    padding: 6,
  },
});
