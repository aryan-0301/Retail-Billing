import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { getPurchases, type PurchaseResponseDTO } from '@/services/purchaseService';
import { getSuppliers } from '@/services/customerSupplierService';


const Purchase_History: React.FC = () => {
    const [purchases, setPurchases] = useState<PurchaseResponseDTO[]>([]);
    const [suppliersMap, setSuppliersMap] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(true);

    const [refreshing, setRefreshing] = useState(false);


    const fetchPurchases = async () => {
        try {
            const [paramsData, suppliersData] = await Promise.all([
                getPurchases(),
                getSuppliers()
            ]);

            // Create a map of supplier ID to name
            const sMap: Record<string, string> = {};
            if (suppliersData && Array.isArray(suppliersData)) {
                suppliersData.forEach((s: any) => {
                    if (s.id && s.name) {
                        sMap[String(s.id)] = s.name;
                    }
                });
            }
            setSuppliersMap(sMap);
            setPurchases(paramsData);

        } catch (error) {
            console.error('Error fetching data:', error);
        } finally {
            setLoading(false);
            setRefreshing(false);
        }
    };


    useEffect(() => {
        fetchPurchases();
    }, []);

    const handleRefresh = () => {
        setRefreshing(true);
        fetchPurchases();
    };

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    const getSupplierNameFromMap = (item: PurchaseResponseDTO) => {
        // 1. Check existing name
        if (item.supplier?.name && item.supplier.name !== 'Unknown') return item.supplier.name;

        // 2. Resolve ID
        const id = item.supplier?.id || item.supplierId || (item as any).supplier_id;

        // 3. Lookup
        if (id) {
            const name = suppliersMap[String(id)];
            if (name) return name;
        }
        return 'Unknown Supplier';
    };

    const renderPurchaseItem = ({ item }: { item: PurchaseResponseDTO }) => (
        <TouchableOpacity
            style={styles.purchaseCard}
            activeOpacity={0.7}
            onPress={() => router.push({
                pathname: '/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Detail',
                params: { id: item.id.toString() }
            } as any)}
        >
            <View style={styles.purchaseCardLeft}>
                <View style={styles.iconContainer}>
                    <Ionicons name="cart" size={24} color="#c6040a" />
                </View>
                <View style={styles.purchaseInfo}>
                    <Text style={styles.billNo}>Bill No: {item.billNo}</Text>
                    <Text style={styles.supplierName}>
                        {getSupplierNameFromMap(item)}
                    </Text>
                    <Text style={styles.date}>{formatDate(item.purchaseDate)}</Text>
                </View>
            </View>
            <View style={styles.purchaseCardRight}>
                <Text style={styles.amount}>₹{item.totalAmount?.toFixed(2) || '0.00'}</Text>
                <Ionicons name="chevron-forward" size={20} color="#999" />
            </View>
        </TouchableOpacity>
    );

    const renderEmptyState = () => (
        <View style={styles.emptyState}>
            <Ionicons name="cart-outline" size={64} color="#ccc" />
            <Text style={styles.emptyStateTitle}>No Purchases Yet</Text>
            <Text style={styles.emptyStateText}>
                Start by adding your first purchase
            </Text>
        </View>
    );

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Purchase History</Text>
                <View style={{ width: 40 }} />
            </View>

            {/* Add New Purchase Button */}
            <View style={styles.buttonContainer}>
                <TouchableOpacity
                    style={styles.addButton}
                    onPress={() => router.push({ pathname: '/Homepage/Add_Transaction/Purchase_Transactions/UnifiedPurchaseTransaction', params: { type: 'Purchase' } } as any)}
                    activeOpacity={0.8}
                >
                    <Ionicons name="add-circle" size={24} color="#fff" />
                    <Text style={styles.addButtonText}>Add New Purchase</Text>
                </TouchableOpacity>
            </View>

            {/* Purchase List */}
            {loading ? (
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#c6040a" />
                </View>
            ) : (
                <FlatList
                    data={purchases}
                    renderItem={renderPurchaseItem}
                    keyExtractor={(item) => item.id.toString()}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={renderEmptyState}
                    refreshing={refreshing}
                    onRefresh={handleRefresh}
                />
            )}
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    backButton: {
        padding: 8,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#333',
    },
    buttonContainer: {
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#e0e0e0',
    },
    addButton: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#c6040a',
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 8,
        gap: 8,
    },
    addButtonText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#fff',
    },
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
        flexGrow: 1,
    },
    purchaseCard: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 8,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    purchaseCardLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#fff5f5',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    purchaseInfo: {
        flex: 1,
    },
    billNo: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 4,
    },
    supplierName: {
        fontSize: 14,
        color: '#666',
        marginBottom: 2,
    },
    date: {
        fontSize: 12,
        color: '#999',
    },
    purchaseCardRight: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    amount: {
        fontSize: 16,
        fontWeight: '700',
        color: '#c6040a',
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 60,
    },
    emptyStateTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#666',
        marginTop: 16,
        marginBottom: 8,
    },
    emptyStateText: {
        fontSize: 14,
        color: '#999',
        textAlign: 'center',
    },
});

export default Purchase_History;
