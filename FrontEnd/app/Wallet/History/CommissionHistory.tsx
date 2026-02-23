import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { getWalletEntries, WalletEntryDTO } from '../../../services/walletService';
import { getInvoice } from '../../../services/invoice';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getUserData } from '../../../utils/auth';

export const CommissionHistory = () => {
    const router = useRouter();
    const [history, setHistory] = useState<WalletEntryDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        setLoading(true);
        setError(null);
        try {
            const user = await getUserData();
            const userId = user?.id;

            // GET /wallet/entries — backend returns only current user's commission data
            const data = await getWalletEntries();
            const filteredData = userId ? data.filter(item => item.userId === userId) : data;

            // Sort by date descending, display everything from the endpoint
            filteredData.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            setHistory(filteredData);
        } catch (error) {
            console.error('Failed to load commission history:', error);
            setError('Failed to load commission history.');
        } finally {
            setLoading(false);
        }
    };

    const handlePress = async (item: WalletEntryDTO) => {
        if (item.invoiceId) {
            try {
                const invoiceDetails = await getInvoice(item.invoiceId);
                router.push({
                    pathname: '/Invoice/invoice',
                    params: { invoice: JSON.stringify(invoiceDetails) }
                });
            } catch (error) {
                console.error("Failed to fetch invoice details", error);
            }
        }
    };

    const renderItem = ({ item }: { item: WalletEntryDTO }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => handlePress(item)}
            disabled={!item.invoiceId}
        >
            <View style={[styles.iconContainer, { backgroundColor: '#FFF3E0' }]}>
                <Ionicons name="cash-outline" size={24} color="#FF9800" />
            </View>

            <View style={styles.details}>
                <View style={styles.row}>
                    <Text style={styles.type} numberOfLines={1}>{item.description || 'Commission'}</Text>
                    <Text style={[styles.amount, { color: '#F44336' }]}>-₹{item.amount.toFixed(2)}</Text>
                </View>

                <View style={styles.row}>
                    <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()}</Text>
                </View>

                <View style={styles.metaRow}>
                    {item.invoiceId ? (
                        <>
                            <Text style={styles.invoiceNumber}>Invoice #{item.invoiceId}</Text>
                            <Ionicons name="chevron-forward" size={16} color="#000" />
                        </>
                    ) : (
                        item.referenceId ? <Text style={styles.invoice} numberOfLines={1}>{item.referenceId}</Text> : null
                    )}
                </View>
            </View>
        </TouchableOpacity>
    );

    if (loading) {
        return <ActivityIndicator size="large" color="#c6040a" style={{ marginTop: 20 }} />;
    }

    if (error) {
        return (
            <View style={styles.emptyContainer}>
                <Ionicons name="alert-circle-outline" size={48} color="#FF6B6B" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity onPress={loadHistory} style={styles.retryButton}>
                    <Text style={styles.retryText}>Retry</Text>
                </TouchableOpacity>
            </View>
        );
    }

    if (history.length === 0) {
        return (
            <View style={styles.emptyContainer}>
                <Text style={styles.emptyText}>No Commission History Found</Text>
            </View>
        );
    }

    return (
        <FlatList
            data={history}
            renderItem={renderItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.list}
            showsVerticalScrollIndicator={false}
        />
    );
};

const styles = StyleSheet.create({
    list: {
        padding: 16,
    },
    card: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    iconContainer: {
        width: 40,
        height: 40,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    details: {
        flex: 1,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 2,
    },
    metaRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    type: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        flex: 1,
        marginRight: 8,
    },
    date: {
        fontSize: 12,
        color: '#888',
    },
    invoice: {
        fontSize: 12,
        color: '#999',
    },
    invoiceNumber: {
        fontSize: 12,
        color: '#555',
        fontWeight: '500',
        backgroundColor: '#F5F5F5',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        overflow: 'hidden',
    },
    amount: {
        fontSize: 16,
        fontWeight: '700',
    },
    emptyContainer: {
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 50,
        paddingHorizontal: 20,
    },
    emptyText: {
        fontSize: 16,
        color: '#999',
    },
    errorText: {
        fontSize: 16,
        color: '#666',
        textAlign: 'center',
        marginTop: 10,
        marginBottom: 20,
    },
    retryButton: {
        paddingHorizontal: 20,
        paddingVertical: 10,
        backgroundColor: '#c6040a',
        borderRadius: 8,
    },
    retryText: {
        color: '#fff',
        fontWeight: '600',
    }
});
