import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { FileSpreadsheet, CheckCheck } from 'lucide-react-native';
import { colors, radius } from '../../theme/theme';
import { useAuditLogsQuery, useNotificationsQuery } from '../../data/queries/usePmsQueries';
import { useMarkNotificationReadMutation } from '../../data/mutations/usePmsMutations';
import { SearchBar } from '../../shared/components/SearchBar';
import { RecordCard } from '../../shared/components/RecordCard';
import { EmptyState, LoadingSkeleton } from '../../shared/components/StateViews';
import { formatDateTime } from '../../shared/utils/formatters';
import { printService } from '../../services/print.service';

export function AuditLogsScreen({ hotelId }: { hotelId: string }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const logsQ = useAuditLogsQuery(hotelId, { page, limit: 50, search });
  const logs = logsQ.data?.logs || [];

  const exportCsv = () => {
    const csv = [
      'DateTime,Action,PerformedBy,Details',
      ...logs.map(
        (l) =>
          `"${l.dateTime || ''}","${l.action}","${l.performedBy}","${String(l.details || '').replace(/"/g, '""')}"`
      ),
    ].join('\n');
    printService.shareText(csv, `DirectStay-AuditLogs-P${page}.csv`);
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Immutable Audit Logs</Text>
          <Text style={styles.sub}>
            {logsQ.data?.total || logs.length} server-verified audit events
          </Text>
        </View>
        <TouchableOpacity style={styles.exportBtn} onPress={exportCsv}>
          <FileSpreadsheet size={14} color={colors.espresso} />
          <Text style={styles.exportTxt}>Export CSV</Text>
        </TouchableOpacity>
      </View>

      <View style={{ paddingHorizontal: 14, paddingTop: 10 }}>
        <SearchBar value={search} onChangeText={setSearch} placeholder="Filter by action, user, details..." />
      </View>

      {logsQ.isLoading ? (
        <View style={{ padding: 14 }}>
          <LoadingSkeleton rows={5} />
        </View>
      ) : (
        <FlatList
          data={logs}
          keyExtractor={(item, idx) => item.id || String(idx)}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={logsQ.isFetching} onRefresh={() => logsQ.refetch()} tintColor={colors.gold} />}
          ListEmptyComponent={<EmptyState title="No Audit Events Found" />}
          renderItem={({ item }) => (
            <RecordCard
              title={item.action}
              subtitle={`${item.performedBy} • ${formatDateTime(item.dateTime)}`}
              status="Audited"
              details={[{ label: 'Details', value: item.details }]}
            />
          )}
          ListFooterComponent={
            (logsQ.data?.totalPages || 1) > 1 ? (
              <View style={styles.pager}>
                <TouchableOpacity
                  style={styles.pageBtn}
                  disabled={page <= 1}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <Text style={styles.pageBtnTxt}>← Prev</Text>
                </TouchableOpacity>
                <Text style={styles.pageNum}>
                  Page {page} / {logsQ.data?.totalPages}
                </Text>
                <TouchableOpacity
                  style={styles.pageBtn}
                  disabled={page >= (logsQ.data?.totalPages || 1)}
                  onPress={() => setPage((p) => p + 1)}
                >
                  <Text style={styles.pageBtnTxt}>Next →</Text>
                </TouchableOpacity>
              </View>
            ) : null
          }
        />
      )}
    </View>
  );
}

export function NotificationsScreen({ hotelId }: { hotelId: string }) {
  const notifQ = useNotificationsQuery(hotelId, false);
  const markReadMut = useMarkNotificationReadMutation(hotelId);
  const items = notifQ.data?.notifications || [];

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Notifications Center</Text>
          <Text style={styles.sub}>{notifQ.data?.unreadCount || 0} unread alerts</Text>
        </View>
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={() => markReadMut.mutate(undefined)}
        >
          <CheckCheck size={14} color={colors.espresso} />
          <Text style={styles.exportTxt}>Mark All Read</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={notifQ.isFetching} onRefresh={() => notifQ.refetch()} tintColor={colors.gold} />}
        ListEmptyComponent={<EmptyState title="All Caught Up" subtitle="New booking, checkout & system alerts appear here." />}
        renderItem={({ item }) => (
          <RecordCard
            title={item.title}
            subtitle={`${item.message}\n${formatDateTime(item.createdAt)}`}
            status={item.read ? 'Read' : 'Unread'}
            actions={
              !item.read
                ? [{ label: 'Mark Read', variant: 'primary', onPress: () => markReadMut.mutate(item.id) }]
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: 16.5, fontWeight: '800', color: colors.textPrimary },
  sub: { fontSize: 11.5, color: colors.textSecondary, marginTop: 2 },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.gold,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: radius.sm,
  },
  exportTxt: { fontSize: 12, fontWeight: '800', color: colors.espresso },
  list: { padding: 14, paddingBottom: 32 },
  pager: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  pageBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.espresso,
  },
  pageBtnTxt: { fontSize: 12, fontWeight: '700', color: colors.gold },
  pageNum: { fontSize: 12.5, fontWeight: '700', color: colors.textSecondary },
});
