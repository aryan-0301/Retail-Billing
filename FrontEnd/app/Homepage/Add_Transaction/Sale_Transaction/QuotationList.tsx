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
import { getQuotationsByUser, convertQuotationToSaleInvoice, getQuotationById } from '../../../../services/saleTransactions';
import { useAppAlert } from '../../../../components/App_Components/AppAlertProvider';
import { generateInvoiceHtml, mapQuotationToInvoiceData } from '../../../../utils/invoiceGenerator';

type FilterType = 'All' | 'Open' | 'Closed';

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

const buildQuotationHtml = (quotation: any, businessName: string, businessEmail: string): string => {
    const invoiceData = mapQuotationToInvoiceData(quotation, businessName, businessEmail);
    return generateInvoiceHtml(invoiceData);
};

export default function QuotationList() {
    const { showAlert } = useAppAlert();
    const [userId, setUserId] = useState<number | null>(null);
    const [quotations, setQuotations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [filter, setFilter] = useState<FilterType>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [convertingId, setConvertingId] = useState<number | null>(null);

    // Preview state
    const [showPreview, setShowPreview] = useState(false);
    const [selectedQuotation, setSelectedQuotation] = useState<any>(null);
    const [userData, setUserData] = useState<any>(null);

    const load = useCallback(async () => {
        try {
            const user = await getUserData();
            setUserData(user);
            if (!user?.id) {
                setLoading(false);
                return;
            }
            setUserId(Number(user.id));
            const list = await getQuotationsByUser();
            setQuotations(Array.isArray(list) ? list : []);
        } catch (e) {
            console.error('Quotation list load error', e);
            setQuotations([]);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    }, []);

    React.useEffect(() => {
        load();
    }, [load]);

    // If no quotations, redirect to form
    React.useEffect(() => {
        if (!loading && userId != null && quotations.length === 0) {
            router.replace('/Homepage/Add_Transaction/Sale_Transaction/Estimate_Quotation' as any);
        }
    }, [loading, userId, quotations.length]);

    const onRefresh = useCallback(() => {
        setRefreshing(true);
        load();
    }, [load]);

    const filteredQuotations = useMemo(() => {
        let list = quotations;
        const q = (searchQuery || '').trim().toLowerCase();
        if (q) {
            list = list.filter(
                (o) =>
                    (o.customerName || '').toLowerCase().includes(q) ||
                    (o.refNo || '').toLowerCase().includes(q) ||
                    String(o.id || '').includes(q)
            );
        }
        if (filter === 'Open') {
            list = list.filter((o) => o.status !== 'CLOSED');
        } else if (filter === 'Closed') {
            list = list.filter((o) => o.status === 'CLOSED');
        }
        return list;
    }, [quotations, filter, searchQuery]);

    const handleConvertToSale = useCallback(
        async (quotation: any) => {
            if (!userId) return;
            const id = quotation.id;
            setConvertingId(id);
            try {
                const saleInvoice = await convertQuotationToSaleInvoice(id);
                showAlert({
                    type: 'success',
                    title: 'Converted',
                    message: `Quotation converted to Sale Invoice #${saleInvoice.refNo || saleInvoice.id}.`,
                    primaryLabel: 'OK',
                    onPrimaryPress: () => load()
                });
            } catch (err: any) {
                const data = err?.response?.data;
                const msg = (typeof data === 'string' ? data : data?.message) || err?.message || 'Failed to convert';
                showAlert({ type: 'error', title: 'Error', message: msg, primaryLabel: 'OK' });
            } finally {
                setConvertingId(null);
            }
        },
        [userId, showAlert, load]
    );

    const handleOpenQuotation = useCallback(
        async (quotation: any) => {
            // Show what we have immediately
            setSelectedQuotation(quotation);
            setShowPreview(true);

            // Fetch full details if possible/needed
            // Assuming getUserData has already run and we have userId in scope or from hook
            if (userId) {
                try {
                    const fullDetails = await getQuotationById(quotation.id, userId);
                    setSelectedQuotation(fullDetails);
                } catch (e) {
                    console.log('Failed to fetch full quotation details', e);
                }
            }
        },
        [userId]
    );

    if (loading && quotations.length === 0) {
        return (
            <SafeAreaView style={styles.screen} edges={['top']}>
                <View style={styles.loadingWrap}>
                    <ActivityIndicator size="large" color="#c6040a" />
                    <Text style={styles.loadingText}>Loading…</Text>
                </View>
            </SafeAreaView>
        );
    }

    if (quotations.length === 0) {
        return null;
    }

    const filters: FilterType[] = ['All', 'Open', 'Closed'];

    return (
        <SafeAreaView style={styles.screen} edges={['top']}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color="#333" />
                </TouchableOpacity>
                <Text style={styles.title}>Quotations / Estimates</Text>
            </View>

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

            <View style={styles.searchWrap}>
                <Ionicons name="search" size={20} color="#999" />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search Quotation"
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
                {filteredQuotations.map((quo) => {
                    const isClosed = quo.status === 'CLOSED';
                    const amount = quo.amount != null ? Number(quo.amount) : 0;

                    return (
                        <TouchableOpacity
                            key={quo.id}
                            style={styles.card}
                            onPress={() => handleOpenQuotation(quo)}
                            activeOpacity={0.7}
                        >
                            <View style={styles.cardTop}>
                                <Text style={styles.cardCustomer}>{quo.customerName || '—'}</Text>
                                <View style={styles.cardMeta}>
                                    <View style={[styles.badge, isClosed ? styles.badgeClosed : styles.badgeOpen]}>
                                        <Text style={[styles.badgeText, isClosed ? styles.badgeTextClosed : styles.badgeTextOpen]}>
                                            {isClosed ? 'CLOSED' : 'OPEN'}
                                        </Text>
                                    </View>
                                    <Text style={styles.cardRef}>#{quo.refNo ?? quo.id}</Text>
                                    <Text style={styles.cardDate}>{formatDate(quo.date)}</Text>
                                </View>
                            </View>
                            <Text style={styles.cardAmount}>₹{formatAmount(amount)}</Text>

                            <View style={styles.cardActions}>
                                {isClosed ? (
                                    <View style={styles.convertedBadge}>
                                        <Ionicons name="checkmark-circle" size={16} color="#065F46" />
                                        <Text style={styles.convertedText}>Converted to Sale Invoice</Text>
                                    </View>
                                ) : (
                                    <TouchableOpacity
                                        style={styles.primaryBtn}
                                        onPress={() => handleConvertToSale(quo)}
                                        disabled={convertingId === quo.id}
                                    >
                                        {convertingId === quo.id ? (
                                            <ActivityIndicator size="small" color="#fff" />
                                        ) : (
                                            <Text style={styles.primaryBtnText}>Convert to Sale</Text>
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
                onPress={() => router.push('/Homepage/Add_Transaction/Sale_Transaction/Estimate_Quotation' as any)}
            >
                <Ionicons name="add" size={28} color="#fff" />
                <Text style={styles.fabText}>Add Quotation</Text>
            </TouchableOpacity>

            {/* Quotation Preview Modal */}
            <Modal
                visible={showPreview}
                transparent
                animationType="slide"
                onRequestClose={() => setShowPreview(false)}
            >
                <SafeAreaView style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Quotation Preview</Text>
                            <TouchableOpacity onPress={() => setShowPreview(false)}>
                                <Ionicons name="close-circle" size={28} color="#c6040a" />
                            </TouchableOpacity>
                        </View>
                        <View style={styles.webviewContainer}>
                            {selectedQuotation && (
                                <WebView
                                    source={{ html: buildQuotationHtml(selectedQuotation, userData?.businessName, userData?.email) }}
                                    style={styles.webview}
                                    originWhitelist={['*']}
                                />
                            )}
                        </View>
                        <View style={styles.modalActions}>
                            <TouchableOpacity
                                style={styles.actionButton}
                                onPress={async () => {
                                    if (!selectedQuotation) return;
                                    const html = buildQuotationHtml(selectedQuotation, userData?.businessName, userData?.email);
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
                                    if (!selectedQuotation) return;
                                    const html = buildQuotationHtml(selectedQuotation, userData?.businessName, userData?.email);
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
    screen: { flex: 1, backgroundColor: '#F5F7FA' },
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
    title: { fontSize: 20, fontWeight: '700', color: '#333' },
    filterScroll: { maxHeight: 48, backgroundColor: '#fff' },
    filterContent: { paddingHorizontal: 16, paddingVertical: 10, gap: 8, flexDirection: 'row', alignItems: 'center' },
    filterChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
    filterChipActive: { backgroundColor: '#c6040a' },
    filterChipText: { fontSize: 13, color: '#666' },
    filterChipTextActive: { color: '#fff', fontWeight: '600' },
    searchWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        marginHorizontal: 16,
        marginTop: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    searchInput: { flex: 1, marginLeft: 8, fontSize: 15, paddingVertical: 0, color: '#333' },
    list: { flex: 1 },
    listContent: { padding: 16, paddingBottom: 100 },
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
    cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    cardCustomer: { fontSize: 16, fontWeight: '600', color: '#333', flex: 1 },
    cardMeta: { alignItems: 'flex-end' },
    badge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, alignSelf: 'flex-end', marginBottom: 4 },
    badgeOpen: { backgroundColor: '#FEF3C7' },
    badgeClosed: { backgroundColor: '#D1FAE5' },
    badgeText: { fontSize: 11, fontWeight: '700' },
    badgeTextOpen: { color: '#92400E' },
    badgeTextClosed: { color: '#065F46' },
    cardRef: { fontSize: 12, color: '#666' },
    cardDate: { fontSize: 12, color: '#666', marginTop: 2 },
    cardAmount: { fontSize: 18, fontWeight: '700', color: '#333', marginTop: 8 },
    cardActions: { marginTop: 12 },
    primaryBtn: {
        backgroundColor: '#c6040a',
        height: 48,
        paddingHorizontal: 20,
        borderRadius: 8,
        alignSelf: 'flex-end',
        minWidth: 160,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
    convertedBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        backgroundColor: '#D1FAE5',
        paddingHorizontal: 12,
        paddingVertical: 8,
        borderRadius: 6,
        alignSelf: 'flex-start',
    },
    convertedText: { color: '#065F46', fontSize: 12, fontWeight: '600' },
    fab: {
        position: 'absolute',
        bottom: 24,
        left: 24,
        right: 24,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#c6040a',
        paddingVertical: 16,
        borderRadius: 28,
        shadowColor: '#c6040a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
        elevation: 6,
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
