import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import { getWalletTransactions, WalletTransactionDTO } from '../../../services/walletService';
import { Ionicons } from '@expo/vector-icons';

export const TopUpHistory = () => {
    const [history, setHistory] = useState<WalletTransactionDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getWalletTransactions();
            console.log(`🔍 [TopUpHistory] Total transactions from API: ${data.length}`);
            const uniqueUserIds = [...new Set(data.map(d => d.userId))];
            console.log(`🔍 [TopUpHistory] Unique userIds in response: ${JSON.stringify(uniqueUserIds)}`);
            const topUps = data.filter(item =>
                (item.transactionGroup === 'WALLET_TOPUP' || item.type === 'CREDIT') &&
                // Ensure it's not a commission or loan disbursement if those are also CREDIT
                !item.subType?.includes('COMMISSION')
            );
            // Sort by date descending
            topUps.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
            setHistory(topUps);
        } catch (error) {
            console.error('Failed to load wallet top-up history:', error);
            setError('Failed to load top-up history.');
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: WalletTransactionDTO }) => (
        <View style={styles.card}>
            <View style={styles.iconContainer}>
                <Ionicons name="wallet-outline" size={24} color="#4CAF50" />
            </View>
            <View style={styles.details}>
                <Text style={styles.type}>{item.description || 'Wallet Top Up'}</Text>
                <Text style={styles.date}>{new Date(item.createdAt).toLocaleDateString()} {new Date(item.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
                {item.referenceId && <Text style={styles.invoice}>Ref: {item.referenceId}</Text>}
            </View>
            <Text style={styles.amount}>+₹{item.amount.toFixed(2)}</Text>
        </View>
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
                <Text style={styles.emptyText}>No Top Up History Found</Text>
            </View>
        );
    }

    return (
        <FlatList
            data={history}
            renderItem={renderItem}
            keyExtractor={(item) => item.transactionId.toString()}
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
        backgroundColor: '#E8F5E9',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 12,
    },
    details: {
        flex: 1,
    },
    type: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    date: {
        fontSize: 12,
        color: '#666',
        marginTop: 4,
    },
    invoice: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    amount: {
        fontSize: 16,
        fontWeight: '700',
        color: '#4CAF50',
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
