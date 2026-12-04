import React, { useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Linking,
  RefreshControl,
} from 'react-native';
import { colors } from '../../theme/theme';
import { PmsStateSnapshot } from '../../types/pms';
import { ModuleTabs } from '../../shared/components/ModuleTabs';
import { SearchBar } from '../../shared/components/SearchBar';
import { RecordCard } from '../../shared/components/RecordCard';
import { EmptyState, KpiRail } from '../../shared/components/StateViews';
import { formatCurrency, safeNum } from '../../shared/utils/formatters';
import { printService } from '../../services/print.service';

interface GuestsScreenProps {
  state: PmsStateSnapshot;
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function GuestsScreen({ state, isRefreshing, onRefresh }: GuestsScreenProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState('all');

  const guests = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        name: string;
        mobile: string;
        email?: string;
        stays: number;
        totalSpent: number;
        inHouse: boolean;
        idProof?: string;
      }
    >();

    state.bookings.forEach((b) => {
      const key = String(b.mobile || b.guestName).trim().toLowerCase();
      if (!key) return;
      const prev = map.get(key) || {
        key,
        name: b.guestName,
        mobile: b.mobile,
        email: b.email,
        stays: 0,
        totalSpent: 0,
        inHouse: false,
        idProof: b.idNumber || b.aadhaarNumber,
      };
      prev.stays += 1;
      prev.totalSpent += safeNum(b.totalPayable || b.bookingAmount);
      map.set(key, prev);
    });

    state.checkins.forEach((c) => {
      const key = String(c.mobile || c.phone || c.guestName).trim().toLowerCase();
      if (!key) return;
      const prev = map.get(key) || {
        key,
        name: c.guestName,
        mobile: c.mobile || c.phone || '',
        email: c.email,
        stays: 0,
        totalSpent: 0,
        inHouse: false,
        idProof: c.idNumber || c.aadhaarNumber,
      };
      if (c.status !== 'Checked Out' && c.status !== 'Cancelled') {
        prev.inHouse = true;
      }
      map.set(key, prev);
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [state.bookings, state.checkins]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (tab === 'in-house' && !g.inHouse) return false;
      if (tab === 'repeat' && g.stays < 2) return false;
      if (!q) return true;
      return (
        g.name.toLowerCase().includes(q) ||
        g.mobile.toLowerCase().includes(q) ||
        String(g.email || '').toLowerCase().includes(q)
      );
    });
  }, [guests, tab, search]);

  return (
    <View style={styles.container}>
      <ModuleTabs
        moduleTitle="Guest Directory & CRM"
        tabs={[
          { id: 'all', label: 'All Guests', count: guests.length },
          { id: 'in-house', label: 'In-House', count: guests.filter((g) => g.inHouse).length },
          { id: 'repeat', label: 'Repeat Guests', count: guests.filter((g) => g.stays >= 2).length },
        ]}
        activeTabId={tab}
        onSelectTab={setTab}
      />

      <View style={styles.top}>
        <KpiRail
          items={[
            { label: 'Unique Guests', value: String(guests.length), tone: 'info' },
            { label: 'In-House Now', value: String(guests.filter((g) => g.inHouse).length), tone: 'success' },
            { label: 'Repeat Guests', value: String(guests.filter((g) => g.stays >= 2).length), tone: 'gold' },
          ]}
        />
        <SearchBar value={search} onChangeText={setSearch} placeholder="Search guest name, mobile, email..." />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.key}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.gold} />}
        ListEmptyComponent={<EmptyState title="No Guests Found" />}
        renderItem={({ item }) => (
          <RecordCard
            title={item.name}
            subtitle={`${item.mobile || 'No phone'}${item.email ? ` • ${item.email}` : ''}`}
            amount={formatCurrency(item.totalSpent)}
            status={item.inHouse ? 'In-House' : `${item.stays} Stay${item.stays > 1 ? 's' : ''}`}
            details={[
              { label: 'Total Stays', value: String(item.stays) },
              { label: 'ID Proof', value: item.idProof || '—' },
            ]}
            actions={
              item.mobile
                ? [
                    {
                      label: 'Call Guest',
                      variant: 'outline',
                      onPress: () => Linking.openURL(`tel:${item.mobile}`),
                    },
                    {
                      label: 'WhatsApp',
                      variant: 'primary',
                      onPress: () =>
                        printService.openWhatsApp(item.mobile, `Namaste ${item.name}, greetings from our hotel desk.`),
                    },
                  ]
                : []
            }
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  top: { paddingHorizontal: 14, paddingTop: 12 },
  list: { paddingHorizontal: 14, paddingBottom: 32 },
});
