import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { getSaleInvoiceById } from '../../services/saleTransactions';

const formatDate = (d: string | undefined): string => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return d;
  }
};

const formatAmount = (v: number | string | undefined): string => {
  if (v == null) return '0.00';
  const n = typeof v === 'string' ? parseFloat(v) : v;
  return isNaN(n) ? '0.00' : n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
};

export default function SaleInvoiceView() {
  const params = useLocalSearchParams<{ saleInvoiceId: string }>();
  const id = params.saleInvoiceId ? Number(params.saleInvoiceId) : null;
  const [invoice, setInvoice] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (id == null || isNaN(id)) {
      setError('Invalid invoice');
      setLoading(false);
      return;
    }
    try {
      setError(null);
      const data = await getSaleInvoiceById(id);
      setInvoice(data);
    } catch (e: any) {
      setError(e?.response?.data?.message || e?.message || 'Failed to load invoice');
      setInvoice(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#c6040a" />
          <Text style={styles.loadingText}>Loading invoice…</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !invoice) {
    return (
      <SafeAreaView style={styles.screen} edges={['top']}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#333" />
          </TouchableOpacity>
          <Text style={styles.title}>Invoice</Text>
        </View>
        <View style={styles.center}>
          <Ionicons name="alert-circle-outline" size={48} color="#999" />
          <Text style={styles.errorText}>{error || 'Invoice not found'}</Text>
          <TouchableOpacity style={styles.retryBtn} onPress={load}>
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const amount = invoice.amount != null ? Number(invoice.amount) : 0;
  const received = invoice.receivedAmount != null ? Number(invoice.receivedAmount) : 0;
  const balance = invoice.balanceDue != null ? Number(invoice.balanceDue) : amount - received;
  const items = invoice.items || [];

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        <Text style={styles.title}>Invoice {invoice.refNo || invoice.id}</Text>
      </View>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>TAX INVOICE</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Invoice #</Text>
            <Text style={styles.value}>{invoice.refNo || invoice.id}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Date</Text>
            <Text style={styles.value}>{formatDate(invoice.date)}</Text>
          </View>
          {invoice.customerName ? (
            <View style={styles.row}>
              <Text style={styles.label}>Customer</Text>
              <Text style={styles.value}>{invoice.customerName}</Text>
            </View>
          ) : null}
          {invoice.phoneNumber ? (
            <View style={styles.row}>
              <Text style={styles.label}>Phone</Text>
              <Text style={styles.value}>{invoice.phoneNumber}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Items</Text>
          {items.length === 0 ? (
            <Text style={styles.emptyItems}>No items</Text>
          ) : (
            items.map((item: any, idx: number) => {
              const qty = Number(item.quantity) || 0;
              const rate = Number(item.rate) || 0;
              const amt = item.amount != null ? Number(item.amount) : qty * rate;
              return (
                <View key={item.id ?? idx} style={styles.itemRow}>
                  <View style={styles.itemLeft}>
                    <Text style={styles.itemName}>{item.itemName || '—'}</Text>
                    <Text style={styles.itemMeta}>
                      {qty} × ₹{formatAmount(rate)}
                    </Text>
                  </View>
                  <Text style={styles.itemAmount}>₹{formatAmount(amt)}</Text>
                </View>
              );
            })
          )}
        </View>

        <View style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.label}>Total</Text>
            <Text style={styles.totalAmount}>₹{formatAmount(amount)}</Text>
          </View>
          {received > 0 && (
            <View style={styles.row}>
              <Text style={styles.label}>Received</Text>
              <Text style={styles.value}>₹{formatAmount(received)}</Text>
            </View>
          )}
          {balance !== amount && (
            <View style={styles.row}>
              <Text style={styles.label}>Balance</Text>
              <Text style={styles.value}>₹{formatAmount(balance)}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F5F7FA' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  loadingText: { marginTop: 12, fontSize: 16, color: '#666' },
  errorText: { marginTop: 12, fontSize: 16, color: '#666', textAlign: 'center' },
  retryBtn: { marginTop: 16, paddingVertical: 10, paddingHorizontal: 20, backgroundColor: '#c6040a', borderRadius: 8 },
  retryBtnText: { color: '#fff', fontWeight: '600' },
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
  title: { fontSize: 18, fontWeight: '700', color: '#333' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#333', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  label: { fontSize: 14, color: '#666' },
  value: { fontSize: 14, color: '#333', fontWeight: '500' },
  totalAmount: { fontSize: 18, fontWeight: '700', color: '#333' },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  itemLeft: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600', color: '#333' },
  itemMeta: { fontSize: 12, color: '#666', marginTop: 2 },
  itemAmount: { fontSize: 15, fontWeight: '600', color: '#333' },
  emptyItems: { fontSize: 14, color: '#999' },
});
