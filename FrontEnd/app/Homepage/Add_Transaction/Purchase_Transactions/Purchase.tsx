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
import { getPurchases } from '../../../../services/purchaseService';
import { getSuppliers } from '../../../../services/customerSupplierService';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';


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

export default function Purchase() {
  const { showAlert } = useAppAlert();
  const [userId, setUserId] = useState<number | null>(null);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [suppliersMap, setSuppliersMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const user = await getUserData();
      if (!user?.id) {
        setLoading(false);
        return;
      }
      setUserId(Number(user.id));
      const [res, suppliersData] = await Promise.all([
        getPurchases().catch(() => []),
        getSuppliers().catch(() => [])
      ]);

      const sMap: Record<string, string> = {};
      if (suppliersData && Array.isArray(suppliersData)) {
        suppliersData.forEach((s: any) => {
          if (s.id && s.name) {
            sMap[String(s.id)] = s.name;
          }
        });
      }
      setSuppliersMap(sMap);
      setPurchases(Array.isArray(res) ? res : []);

    } catch (e) {
      console.error('Purchase list load error', e);
      setPurchases([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  // If no purchases, redirect to form
  React.useEffect(() => {
    if (!loading && userId != null && purchases.length === 0) {
      router.replace({
        pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction',
        params: { type: 'Purchase' },
      } as any);
    }
  }, [loading, userId, purchases.length]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    load();
  }, [load]);

  const filteredPurchases = useMemo(() => {
    const q = (searchQuery || '').trim().toLowerCase();
    if (!q) return purchases;
    return purchases.filter(
      (p) =>
        (p.supplier?.name || '').toLowerCase().includes(q) ||
        (p.billNo || '').toLowerCase().includes(q) ||
        String(p.id || '').includes(q)
    );
  }, [purchases, searchQuery]);

  if (loading && purchases.length === 0) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={styles.loadingText}>Loading…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (purchases.length === 0) return null;

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Purchases</Text>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={20} color="#999" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search Purchase"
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
        {filteredPurchases.map((p) => (
          <View key={p.id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.cardCustomer}>
                {(() => {
                  if (p.supplier?.name && p.supplier.name !== 'Unknown') return p.supplier.name;
                  const id = p.supplier?.id || p.supplierId || (p as any).supplier_id;
                  if (id) {
                    return suppliersMap[String(id)] || 'Unknown Supplier';
                  }
                  return 'Unknown';
                })()}
              </Text>
              <View style={styles.cardMeta}>
                <Text style={styles.cardRef}>#{p.billNo || p.id}</Text>
                <Text style={styles.cardDate}>{formatDate(p.purchaseDate)}</Text>
              </View>
            </View>
            <Text style={styles.cardAmount}>₹{formatAmount(p.totalAmount)}</Text>
            <View style={styles.cardItems}>
              <Text style={styles.itemCount}>Items: {p.items?.length || 0}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() =>
          router.push({
            pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction',
            params: { type: 'Purchase' },
          } as any)
        }
      >
        <Ionicons name="add" size={28} color="#fff" />
        <Text style={styles.fabText}>Add Purchase</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F7FA' },
  loadingWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 12 },
  loadingText: { fontSize: 16, color: '#666' },
  header: { flexDirection: 'row', alignItems: 'center', padding: 16, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  backBtn: { padding: 4, marginRight: 8 },
  title: { fontSize: 20, fontWeight: '700', color: '#333' },
  searchWrap: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', margin: 16, padding: 12, borderRadius: 10, borderWidth: 1, borderColor: '#e0e0e0' },
  searchInput: { flex: 1, marginLeft: 8, fontSize: 15 },
  list: { flex: 1 },
  listContent: { padding: 16, paddingBottom: 100 },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 16, elevation: 2 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between' },
  cardCustomer: { fontSize: 16, fontWeight: '600', color: '#333', flex: 1 },
  cardMeta: { alignItems: 'flex-end' },
  cardRef: { fontSize: 12, color: '#666' },
  cardDate: { fontSize: 12, color: '#666' },
  cardAmount: { fontSize: 18, fontWeight: '700', color: '#333', marginTop: 8 },
  cardItems: { marginTop: 8 },
  itemCount: { fontSize: 13, color: '#666' },
  fab: { position: 'absolute', bottom: 24, left: 24, right: 24, backgroundColor: '#c6040a', padding: 16, borderRadius: 30, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  fabText: { color: '#fff', fontWeight: '700', marginLeft: 8 },
});
