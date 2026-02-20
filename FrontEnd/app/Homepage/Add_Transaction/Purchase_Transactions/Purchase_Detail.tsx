import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { getPurchases, type PurchaseResponseDTO, type ItemInfoDTO, type PurchaseItemDTO } from '@/services/purchaseService';

import { getSupplierById } from '@/services/customerSupplierService';

import { getPurchaseOrderById, type PurchaseOrderDTO } from '@/services/purchaseOrderService';

const Purchase_Detail: React.FC = () => {
    const params = useLocalSearchParams();
    const purchaseId = params.id as string;
    const purchaseOrderId = params.purchaseOrderId as string;

    const [purchase, setPurchase] = useState<PurchaseResponseDTO | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchPurchaseDetail = async () => {
            try {
                if (purchaseOrderId) {
                    // Fetch original Purchase Order data (which has correct quantities)
                    const po = await getPurchaseOrderById(Number(purchaseOrderId));
                    if (po) {
                        // Map PurchaseOrderDTO to PurchaseResponseDTO format
                        const mappedPurchase: PurchaseResponseDTO = {
                            id: po.id!, // Use PO ID or Converted ID? Usually PO ID for display
                            billNo: po.refNo || `PO-${po.id}`,
                            purchaseDate: po.createdAt ? new Date(po.createdAt).toISOString() : new Date().toISOString(),
                            supplier: {
                                name: po.partyName || po.supplierName || 'Unknown',
                                phone: '', // PO doesn't have phone in top-level
                                // We might need to fetch supplier details separately if phone is needed, 
                                // but for now let's use what we have or empty
                            },
                            items: (po.items || []).map(item => ({
                                id: 0, // Placeholder ID for display
                                itemId: item.itemId,
                                name: item.itemName || 'Item',
                                quantity: item.quantity,
                                purchasePrice: item.rate,
                                primaryUnit: item.unit,
                                amount: (item.quantity || 0) * (item.rate || 0),
                            }) as PurchaseItemDTO),

                            totalAmount: po.totalAmount,
                        };
                        setPurchase(mappedPurchase);
                    }
                } else if (purchaseId) {
                    // Fallback to fetching Purchase (which might have wrong inventory stock quantities)
                    const purchases = await getPurchases();
                    const found = purchases.find(p =>
                        p.id.toString() === purchaseId ||
                        p.billNo === purchaseId ||
                        (purchaseId.includes('-') && p.billNo === purchaseId)
                    );
                    if (found) {
                        // If supplier name is missing or "Unknown" and we have an ID, fetch it
                        // Check both top-level supplierId and nested supplier.id and snake_case
                        const sId = found.supplierId || found.supplier?.id || (found as any).supplier_id;

                        if ((!found.supplier?.name || found.supplier.name === 'Unknown') && sId) {
                            try {
                                const supplierData = await getSupplierById(sId);
                                if (supplierData) {
                                    found.supplier = {
                                        ...found.supplier,
                                        name: supplierData.name,
                                        phone: supplierData.phone,
                                        // add other fields if needed
                                    };
                                }
                            } catch (e) {
                                console.error('Failed to fetch supplier details for purchase:', e);
                            }
                        }
                        setPurchase(found);
                    }
                }
            } catch (error) {
                console.error('Error fetching purchase detail:', error);
            } finally {
                setLoading(false);
            }
        };

        if (purchaseId || purchaseOrderId) {
            fetchPurchaseDetail();
        }
    }, [purchaseId, purchaseOrderId]);

    const formatDate = (dateString: string) => {
        const date = new Date(dateString);
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();
        return `${day}/${month}/${year}`;
    };

    if (loading) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#c6040a" />
                </View>
            </SafeAreaView>
        );
    }

    if (!purchase) {
        return (
            <SafeAreaView style={styles.container} edges={['top']}>
                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#c6040a" />
                    </TouchableOpacity>
                    <Text style={styles.headerTitle}>Purchase Detail</Text>
                    <View style={{ width: 40 }} />
                </View>
                <View style={styles.errorContainer}>
                    <Text style={styles.errorText}>Purchase not found</Text>
                </View>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container} edges={['top']}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Purchase Detail</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView style={styles.content}>
                {/* Purchase Info Card */}
                <View style={styles.card}>
                    <View style={styles.cardHeader}>
                        <Text style={styles.cardTitle}>Purchase Information</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Bill No:</Text>
                        <Text style={styles.infoValue}>{purchase.billNo}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Supplier:</Text>
                        <Text style={styles.infoValue}>{purchase.supplier?.name || 'N/A'}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Date:</Text>
                        <Text style={styles.infoValue}>{formatDate(purchase.purchaseDate)}</Text>
                    </View>

                    <View style={styles.infoRow}>
                        <Text style={styles.infoLabel}>Phone:</Text>
                        <Text style={styles.infoValue}>{purchase.supplier?.phone || 'N/A'}</Text>
                    </View>
                </View>

                {/* Items Card */}
                {purchase.items && purchase.items.length > 0 && (
                    <View style={styles.card}>
                        <View style={styles.cardHeader}>
                            <Text style={styles.cardTitle}>Items ({purchase.items.length})</Text>
                        </View>

                        {purchase.items.map((item, index) => (
                            <View key={index} style={styles.itemRow}>
                                <View style={styles.itemLeft}>
                                    <Text style={styles.itemName}>{item.name}</Text>
                                    <Text style={styles.itemDetails}>
                                        Qty: {item.quantity} {item.primaryUnit || 'Unit'} × ₹{item.purchasePrice?.toFixed(2) || '0.00'}
                                        {item.discountPercent ? ` (-${item.discountPercent}%)` : ''}
                                        {item.discountAmount ? ` (-₹${item.discountAmount})` : ''}
                                    </Text>
                                </View>
                                <Text style={styles.itemTotal}>
                                    ₹{item.amount ? item.amount.toFixed(2) : ((item.quantity || 0) * (item.purchasePrice || 0)).toFixed(2)}
                                </Text>
                            </View>
                        ))}
                    </View>
                )}

                {/* Total Card */}
                <View style={styles.card}>
                    <View style={styles.totalRow}>
                        <Text style={styles.totalLabel}>Total Amount</Text>
                        <Text style={styles.totalAmount}>₹{purchase.totalAmount?.toFixed(2) || '0.00'}</Text>
                    </View>
                </View>
            </ScrollView>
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
    loadingContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    errorText: {
        fontSize: 16,
        color: '#999',
    },
    content: {
        flex: 1,
        padding: 16,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 16,
        marginBottom: 16,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.1,
        shadowRadius: 2,
        elevation: 2,
    },
    cardHeader: {
        marginBottom: 16,
        paddingBottom: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f0f0f0',
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    infoRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
    },
    infoLabel: {
        fontSize: 14,
        color: '#666',
    },
    infoValue: {
        fontSize: 14,
        fontWeight: '500',
        color: '#333',
    },
    itemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f5f5f5',
    },
    itemLeft: {
        flex: 1,
    },
    itemName: {
        fontSize: 14,
        fontWeight: '500',
        color: '#333',
        marginBottom: 4,
    },
    itemDetails: {
        fontSize: 12,
        color: '#666',
    },
    itemTotal: {
        fontSize: 14,
        fontWeight: '600',
        color: '#c6040a',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    totalLabel: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    totalAmount: {
        fontSize: 20,
        fontWeight: '700',
        color: '#c6040a',
    },
});

export default Purchase_Detail;
