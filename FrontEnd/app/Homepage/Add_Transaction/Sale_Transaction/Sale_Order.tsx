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
  Modal,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { getUserData } from '../../../../utils/auth';
import { getSaleOrdersByUser, convertSaleOrderToSaleInvoice, getSaleInvoiceById } from '../../../../services/saleTransactions';
import { getConvertedSaleOrders, setConvertedSaleOrder } from '../../../../services/saleOrderConversionStorage';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';
import { generateInvoiceHtml, mapSaleOrderToInvoiceData, mapSaleInvoiceToInvoiceData } from '../../../../utils/invoiceGenerator';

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

export default function Sale_Order() {
  const { showAlert } = useAppAlert();
  const [userId, setUserId] = useState<number | null>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [convertedMap, setConvertedMap] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<FilterType>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [convertingId, setConvertingId] = useState<number | null>(null);

  // Preview state
  const [showPreview, setShowPreview] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);

  const load = useCallback(async () => {
    try {
      const user = await getUserData();
      setUserData(user);
      if (!user?.id) {
        setLoading(false);
        return;
      }
      const uid = Number(user.id);
      setUserId(uid);
      const [orderList, conv] = await Promise.all([
        getSaleOrdersByUser().catch(() => []),
        getConvertedSaleOrders(),
      ]);
      setOrders(Array.isArray(orderList) ? orderList : []);
      setConvertedMap(conv);
    } catch (e) {
      console.error('Sale order list load error', e);
      setOrders([]);
      setConvertedMap({});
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
        pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction',
        params: { type: 'Sale Order' },
      } as any);
    }
  }, [loading, userId, orders.length]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const filteredOrders = useMemo(() => {
    let list = orders;
    const q = (searchQuery || '').trim().toLowerCase();
    if (q) {
      list = list.filter(
        (o) =>
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.refNo || '').toLowerCase().includes(q) ||
          String(o.id || '').includes(q)
      );
    }
    if (filter === 'Open Orders') {
      list = list.filter((o) => !convertedMap[String(o.id)]);
    } else if (filter === 'Closed Orders') {
      list = list.filter((o) => convertedMap[String(o.id)] != null);
    }
    // Reverse order to show recently created orders on top
    return list.reverse();
  }, [orders, convertedMap, filter, searchQuery]);

  const handleConvertToSale = useCallback(
    (order: any) => {
      // Navigate to UnifiedTransaction with type='Sale Invoice' and saleOrderId=order.id
      // This allows the user to edit/verify details before saving as an invoice.
      router.push({
        pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction',
        params: {
          type: 'Sale Invoice',
          saleOrderId: String(order.id),
        },
      } as any);
    },
    []
  );

  const handleOpenOrder = useCallback(
    (order: any) => {
      setSelectedOrder(order);
      setShowPreview(true);
    },
    []
  );

  const handleEditOrder = useCallback((order: any) => {
    setShowPreview(false);
    router.push({
      pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction',
      params: { type: 'Sale Order', saleOrderId: String(order.id) },
    } as any);
  }, []);

  const handleSeeInvoice = useCallback(async (saleInvoiceId: number) => {
    try {
      const invoiceData = await getSaleInvoiceById(saleInvoiceId);
      // Convert to sale order format for display (reuse the same preview)
      setSelectedOrder(invoiceData);
      setShowPreview(true);
    } catch (error) {
      console.error('Failed to fetch sale invoice', error);
    }
  }, []);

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
        <Text style={styles.title}>Sale Orders</Text>
      </View>

      <View style={styles.filterContainer}>
        <Text style={styles.filterLabel}>Choose to view:</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterContent}
        >
          {filters.map((f) => (
            <TouchableOpacity
              key={f}
              onPress={() => setFilter(f)}
              style={[styles.filterChip, filter === f && styles.filterChipActive]}
            >
              <Text style={[styles.filterChipText, filter === f && styles.filterChipTextActive]}>{f}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={20} color="#999" />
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
          const isClosed = convertedMap[String(order.id)] != null;
          const invoiceId = convertedMap[String(order.id)];
          const amount = order.amount != null ? Number(order.amount) : 0;
          const advance = order.advanceAmount != null ? Number(order.advanceAmount) : 0;
          const balance = order.balanceDue != null ? Number(order.balanceDue) : amount - advance;

          return (
            <TouchableOpacity
              key={order.id}
              style={styles.card}
              onPress={() => (isClosed ? (invoiceId ? handleSeeInvoice(invoiceId) : null) : handleOpenOrder(order))}
              activeOpacity={0.7}
            >
              <View style={styles.cardHeader}>
                <View style={styles.cardTitleRow}>
                  <Text style={styles.cardResultName}>{order.customerName || '—'}</Text>
                  <View style={[styles.badge, isClosed ? styles.badgeClosed : styles.badgeOpen]}>
                    <Text style={[styles.badgeText, isClosed ? styles.badgeTextClosed : styles.badgeTextOpen]}>
                      {isClosed ? 'CLOSED' : 'OPEN'}
                    </Text>
                  </View>
                </View>
                <View style={styles.cardMetaInfo}>
                  <Text style={styles.cardId}>#{order.refNo ?? order.id}</Text>
                  <Text style={styles.cardDateText}>{formatDate(order.date)}</Text>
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

              <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
                {isClosed ? (
                  <TouchableOpacity
                    style={styles.viewInvoiceBtn}
                    onPress={() => invoiceId && handleSeeInvoice(invoiceId)}
                  >
                    <Text style={styles.viewInvoiceBtnText}>See Invoice #{invoiceId}</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={styles.convertBtn}
                    onPress={() => handleConvertToSale(order)}
                    disabled={convertingId === order.id}
                  >
                    {convertingId === order.id ? (
                      <ActivityIndicator size="small" color="#c6040a" />
                    ) : (
                      <Text style={styles.convertBtnText}>Convert to Sale</Text>
                    )}
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() =>
          router.push({
            pathname: '/Homepage/Add_Transaction/Sale_Transaction/UnifiedTransaction',
            params: { type: 'Sale Order' },
          } as any)
        }
      >
        <Ionicons name="add" size={28} color="#fff" />
        <Text style={styles.fabText}>Add Sale Order</Text>
      </TouchableOpacity>

      {/* Sale Order Preview Modal */}
      <Modal
        visible={showPreview}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPreview(false)}
      >
        <SafeAreaView style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Sale Order Preview</Text>
              <TouchableOpacity onPress={() => setShowPreview(false)}>
                <Ionicons name="close-circle" size={28} color="#c6040a" />
              </TouchableOpacity>
            </View>
            <View style={styles.webviewContainer}>
              {selectedOrder && (
                <WebView
                  source={{
                    html: generateInvoiceHtml(
                      selectedOrder.status ?
                        mapSaleInvoiceToInvoiceData(selectedOrder, userData?.businessName, userData?.email) :
                        mapSaleOrderToInvoiceData(selectedOrder, userData?.businessName, userData?.email)
                    )
                  }}
                  style={styles.webview}
                  originWhitelist={['*']}
                />
              )}
            </View>
            <View style={styles.modalActions}>
              {!selectedOrder?.status && (
                <TouchableOpacity
                  style={styles.actionButton}
                  onPress={() => {
                    if (selectedOrder) handleEditOrder(selectedOrder);
                  }}
                >
                  <Ionicons name="create-outline" size={20} color="#fff" />
                  <Text style={styles.actionButtonText}>Edit</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={styles.actionButton}
                onPress={async () => {
                  if (!selectedOrder) return;
                  const invoiceData = mapSaleOrderToInvoiceData(selectedOrder, userData?.businessName, userData?.email);
                  const html = generateInvoiceHtml(invoiceData);
                  const file = await Print.printToFileAsync({ html });
                  await Sharing.shareAsync(file.uri);
                }}
              >
                <Ionicons name="share-social-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Share</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionButton, { backgroundColor: '#c6040a' }]}
                onPress={async () => {
                  if (!selectedOrder) return;
                  const invoiceData = mapSaleOrderToInvoiceData(selectedOrder, userData?.businessName, userData?.email);
                  const html = generateInvoiceHtml(invoiceData);
                  await Print.printAsync({ html });
                }}
              >
                <Ionicons name="print-outline" size={20} color="#fff" />
                <Text style={styles.actionButtonText}>Print</Text>
              </TouchableOpacity>
            </View>
          </View>
        </SafeAreaView>
      </Modal>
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
    borderBottomColor: '#eee',
  },
  backBtn: { padding: 4, marginRight: 8 },
  title: { fontSize: 20, fontWeight: '600', color: '#333' },
  filterContainer: { backgroundColor: '#fff', paddingBottom: 12 },
  filterLabel: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 8, color: '#666', fontSize: 14 },
  filterScroll: { maxHeight: 50, backgroundColor: '#fff' },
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
    borderColor: '#eee',
  },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15, paddingVertical: 0, color: '#333' },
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
    elevation: 3,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  cardResultName: { fontSize: 16, fontWeight: '700', color: '#333' },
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
    backgroundColor: '#FFF0F0', // Light red for Sale
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
  },
  convertBtnText: { color: '#c6040a', fontWeight: '700', fontSize: 14 },
  viewInvoiceBtn: {
    marginTop: 16,
    backgroundColor: '#EBF5FF', // Light blue for viewing invoice
    paddingVertical: 10,
    borderRadius: 20,
    alignItems: 'center',
    alignSelf: 'flex-end',
    paddingHorizontal: 20,
  },
  viewInvoiceBtnText: { color: '#3B82F6', fontWeight: '700', fontSize: 14 },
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
  fabText: { color: '#fff', fontWeight: '700', fontSize: 16, marginLeft: 8 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, height: '90%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#eee' },
  modalTitle: { fontSize: 18, fontWeight: 'bold' },
  webviewContainer: { flex: 1, padding: 8 },
  webview: { flex: 1 },
  modalActions: { flexDirection: 'row', padding: 16, gap: 12 },
  actionButton: { flex: 1, height: 50, borderRadius: 12, backgroundColor: '#2576e0', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  actionButtonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
});
