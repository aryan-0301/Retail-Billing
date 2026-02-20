import React, { useCallback, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getUserData } from '../../../../utils/auth';
import { getPurchaseOrders } from '../../../../services/purchaseOrderService';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';

type FilterType = 'All' | 'Open Orders' | 'Closed Orders';

const formatDate = (d: string | undefined): string => {
  if (!d) return '—';
  try {
    const date = new Date(d);
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: '2-digit' });
  } catch {
    return d;
  }
};

const formatAmount = (value: number | string | undefined): string => {
  if (value == null) return '0.00';
  const n = typeof value === 'string' ? parseFloat(value) : value;
  return isNaN(n) ? '0.00' : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export default function Purchase_Order() {
  const { showAlert } = useAppAlert();
  const [userId, setUserId] = useState<number | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const user = await getUserData();
      if (!user?.id) {
        setLoading(false);
        return;
      }
      const uid = Number(user.id);
      setUserId(uid);
      const orderList = await getPurchaseOrders().catch(() => []);
      setOrders(Array.isArray(orderList) ? orderList : []);
    } catch (e) {
      console.error('Purchase order list load error', e);
      setOrders([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  // If no orders, redirect to form
  React.useEffect(() => {
    if (!loading && userId != null && orders.length === 0) {
      router.replace({
        pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction',
        params: { type: 'Purchase Order' },
      } as any);
    }
  }, [loading, userId, orders.length]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const filteredOrders = useMemo(() => {
    let list = [...orders];
    const q = (searchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter(
        (o) =>
          (o.partyName || o.supplierName || '').toLowerCase().includes(q) ||
          String(o.id || '').includes(q)
      );
    }
    if (filter === 'Open Orders') {
      list = list.filter((o) => !o.convertedPurchaseId);
    } else if (filter === 'Closed Orders') {
      list = list.filter((o) => o.convertedPurchaseId != null);
    }

    // Sort by createdAt descending (latest first)
    list.sort((a, b) => {
      const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return dateB - dateA;
    });

    return list;
  }, [orders, filter, searchQuery]);

  const handleConvertToPurchase = useCallback(
    async (order: any) => {
      // Navigate to the form with purchase order data pre-filled
      router.push({
        pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction',
        params: {
          type: 'Purchase',
          purchaseOrderId: String(order.id),
          converting: 'true' // Flag to indicate we're converting from PO
        },
      } as any);
    },
    []
  );

  const handleOpenOrder = useCallback(
    (order: any) => {
      // If the order is closed (converted to purchase), show the purchase details in preview mode
      // BUT pass the purchaseOrderId so we can fetch the original PO data (with correct quantities)
      if (order.convertedPurchaseId) {
        router.push({
          pathname: '/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Detail',
          params: {
            id: String(order.convertedPurchaseId),
            purchaseOrderId: String(order.id) // Pass PO ID to fetch correct quantities
          },
        } as any);
      } else {
        // Otherwise show the purchase order form for editing
        router.push({
          pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction',
          params: {
            type: 'Purchase Order',
            purchaseOrderId: String(order.id),
            mode: 'edit' // Start in edit mode
          },
        } as any);
      }
    },
    []
  );

  if (loading && orders.length === 0) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (orders.length === 0) {
    return null;
  }

  const filters: FilterType[] = ['All', 'Open Orders', 'Closed Orders'];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Purchase Order</Text>
      </View>

      <View style={styles.filterContainer}>
        <Text style={styles.filterLabel}>Choose to view:</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll} contentContainerStyle={styles.filterContent}>
          {filters.map((f) => (
            <TouchableOpacity key={f} onPress={() => setFilter(f)} style={[styles.filterChip, filter === f && styles.filterChipActive]}>
              <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={20} color="#3B82F6" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Order"
          placeholderTextColor="#999"
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      <ScrollView
        style={styles.list}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#c6040a']} />}
      >
        {filteredOrders.map((order) => {
          const isClosed = order.convertedPurchaseId != null;
          const purchaseId = order.convertedPurchaseId;
          const amount = order.totalAmount != null ? Number(order.totalAmount) : 0;
          const advance = order.advanceAmount != null ? Number(order.advanceAmount) : 0;
          const balance = order.balanceDue != null ? Number(order.balanceDue) : amount - advance;

          return (
            <TouchableOpacity
              key={order.id}
              style={styles.card}
              onPress={() => handleOpenOrder(order)}
              activeOpacity={0.7}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardSupplier}>{order.partyName || order.supplierName || '—'}</Text>
                  <View style={[styles.badge, isClosed ? styles.badgeClosed : styles.badgeOpen]}>
                    <Text style={[styles.badgeText, isClosed ? styles.badgeTextClosed : styles.badgeTextOpen]}>
                      {isClosed ? 'CLOSED' : 'OPEN'}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardMetaInfo}>

                  <Text style={styles.cardDateText}>{formatDate(order.createdAt)}</Text>
                </View>
              </View>

              <Text style={styles.cardAmountLarge}>₹{formatAmount(amount)}</Text>

              <View style={styles.cardGrid}>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Advance</Text>
                  <Text style={styles.gridValue}>₹{formatAmount(advance)}</Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Balance</Text>
                  <Text style={styles.gridValue}>₹{formatAmount(balance)}</Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={styles.gridLabel}>Due Date</Text>
                  <Text style={styles.gridValue}>{formatDate(order.dueDate)}</Text>
                </View>
              </View>

              {!isClosed && (
                <TouchableOpacity
                  style={styles.convertBtn}
                  onPress={() => handleConvertToPurchase(order)}
                >
                  <Text style={styles.convertBtnText}>Convert to Purchase</Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() =>
          router.push({
            pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction',
            params: { type: 'Purchase Order' },
          } as any)
        }
      >
        <Ionicons name="add" size={24} color="#fff" />
        <Text style={styles.fabText}>Add Purchase Order</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#EDF5FF' },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 16, color: '#666' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  backBtn: { padding: 4, marginRight: 8 },
  title: { fontSize: 20, fontWeight: '600', color: '#333' },
  filterContainer: { backgroundColor: '#fff', paddingBottom: 12 },
  filterLabel: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, color: '#666', fontSize: 14 },
  filterScroll: { maxHeight: 50 },
  filterContent: { paddingHorizontal: 16, gap: 10 },
  filterChip: { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: '#fff', borderWidth: 1, borderColor: '#eee' },
  filterChipActive: { backgroundColor: '#c6040a', borderColor: '#c6040a' },
  filterChipText: { fontSize: 13, color: '#666' },
  filterChipTextActive: { color: '#fff', fontWeight: '600' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    margin: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#eee'
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15 },
  list: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingBottom: 100 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  cardSupplier: { fontSize: 16, fontWeight: '700', color: '#333' },
  cardMetaInfo: { alignItems: 'flex-end' },
  cardId: { fontSize: 12, color: '#999' },
  cardDateText: { fontSize: 12, color: '#999', marginTop: 2 },
  badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  badgeOpen: { backgroundColor: '#FEF3C7' },
  badgeClosed: { backgroundColor: '#D1FAE5' },
  badgeText: { fontSize: 11, fontWeight: '700' },
  badgeTextOpen: { color: '#D97706' },
  badgeTextClosed: { color: '#059669' },
  cardAmountLarge: { fontSize: 20, fontWeight: '700', color: '#111', marginTop: 8 },
  cardGrid: { flexDirection: 'row', marginTop: 12, borderTopWidth: 1, borderTopColor: '#f9f9f9', paddingTop: 12 },
  gridItem: { flex: 1 },
  gridLabel: { fontSize: 12, color: '#999', marginBottom: 2 },
  gridValue: { fontSize: 13, fontWeight: '600', color: '#444' },
  convertBtn: {
    marginTop: 16,
    backgroundColor: '#EBF5FF',
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    alignSelf: 'flex-end',
    paddingHorizontal: 20
  },
  convertBtnText: { color: '#3B82F6', fontWeight: '700', fontSize: 14 },
  fab: {
    position: 'absolute',
    bottom: 20,
    left: 16,
    right: 16,
    backgroundColor: '#c6040a',
    padding: 12,
    borderRadius: 12,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84
  },
  fabText: { color: '#fff', fontWeight: '700', marginLeft: 8, fontSize: 16 },
});
