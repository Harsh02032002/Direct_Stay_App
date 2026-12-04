import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  Pressable,
  StyleSheet,
} from 'react-native';
import { ChevronDown, Check } from 'lucide-react-native';
import { COLORS } from '../../theme/colors';

export interface ModuleTabItem {
  id: string;
  label: string;
  count?: number;
  group?: string;
}

export type SubTabItem = ModuleTabItem;

export interface ModuleTabsProps {
  title?: string;
  moduleTitle?: string;
  tabs: ModuleTabItem[];
  activeId?: string;
  activeTabId?: string;
  onSelect?: (id: string) => void;
  onSelectTab?: (id: string) => void;
}

export const ModuleTabs: React.FC<ModuleTabsProps> = ({
  title,
  moduleTitle,
  tabs,
  activeId,
  activeTabId,
  onSelect,
  onSelectTab,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const heading = moduleTitle || title || '';
  const selectedId = activeTabId || activeId || tabs[0]?.id || '';
  const handleSelect = onSelectTab || onSelect || (() => {});

  return (
    <View style={styles.wrapper}>
      <View style={styles.titleRow}>
        <Text style={styles.moduleHeading} numberOfLines={1}>
          {heading}
        </Text>
        {tabs.length > 4 && (
          <TouchableOpacity
            onPress={() => setMenuOpen(true)}
            style={styles.menuBtn}
            accessibilityLabel={`All ${heading} Tabs`}
          >
            <Text style={styles.menuBtnText}>All ({tabs.length})</Text>
            <ChevronDown size={13} color={COLORS.goldDark} />
          </TouchableOpacity>
        )}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {tabs.map((tab) => {
          const active = tab.id === selectedId;
          return (
            <TouchableOpacity
              key={tab.id}
              activeOpacity={0.82}
              onPress={() => handleSelect(tab.id)}
              testID={`subtab-${tab.id}`}
              style={[styles.pill, active && styles.pillActive]}
            >
              <Text style={[styles.pillText, active && styles.pillTextActive]} numberOfLines={1}>
                {tab.label}
              </Text>
              {typeof tab.count === 'number' && (
                <View style={[styles.countBadge, active && styles.countBadgeActive]}>
                  <Text style={[styles.countText, active && styles.countTextActive]}>
                    {tab.count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setMenuOpen(false)}>
          <Pressable style={styles.sheet} onPress={() => {}}>
            <Text style={styles.sheetTitle}>{heading} — Select Submodule</Text>
            <ScrollView style={{ maxHeight: 420 }}>
              {tabs.map((tab) => {
                const active = tab.id === selectedId;
                return (
                  <TouchableOpacity
                    key={tab.id}
                    onPress={() => {
                      handleSelect(tab.id);
                      setMenuOpen(false);
                    }}
                    style={[styles.sheetItem, active && styles.sheetItemActive]}
                  >
                    <View style={{ flex: 1 }}>
                      {tab.group ? <Text style={styles.sheetGroup}>{tab.group}</Text> : null}
                      <Text style={[styles.sheetItemText, active && { color: COLORS.goldDark, fontWeight: '800' }]}>
                        {tab.label}
                        {typeof tab.count === 'number' ? ` (${tab.count})` : ''}
                      </Text>
                    </View>
                    {active && <Check size={16} color={COLORS.goldDark} />}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
  },
  moduleHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textHeading,
    flex: 1,
  },
  menuBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: COLORS.goldSoft,
    borderWidth: 1,
    borderColor: COLORS.goldBorder,
  },
  menuBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.goldDark,
  },
  scrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 7,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: COLORS.bg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pillActive: {
    backgroundColor: COLORS.goldSoft,
    borderColor: COLORS.gold,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pillTextActive: {
    color: COLORS.goldDark,
    fontWeight: '800',
  },
  countBadge: {
    minWidth: 18,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
  },
  countBadgeActive: {
    backgroundColor: COLORS.gold,
  },
  countText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  countTextActive: {
    color: COLORS.espresso,
  },
  backdrop: {
    flex: 1,
    backgroundColor: COLORS.overlay,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textHeading,
    marginBottom: 10,
  },
  sheetItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  sheetItemActive: {
    backgroundColor: COLORS.goldSoft,
  },
  sheetGroup: {
    fontSize: 9.5,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  sheetItemText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
});
