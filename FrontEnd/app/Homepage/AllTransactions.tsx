import React, { useState, useEffect, useMemo } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    FlatList,
    TextInput,
    ActivityIndicator,
    StatusBar,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Ionicons from '@expo/vector-icons/Ionicons';
import { getAllTransactions, AllTransactionsListDto } from '../../services/allTransactionService';
import { getSaleReturnsByUser } from '../../services/saleTransactions';
import { getUserData } from '../../utils/auth';

type UnifiedTransaction = {
    id: string | number;
    type: string;
    partyName: string;
    amount: number;
    date: string;
    refNo?: string;
    paymentMode?: string;
    balance?: number;
    createdAt?: string;
    numericId?: number;
};

const FILTER_CATEGORIES = [
    'All',
    'Sale',
    'Purchase',
    'Purchase Order',
    'Purchase Return',
    'Payment In',
    'Payment Out',
    'Expense',
    'Sale Return',
];

export default function AllTransactions() {
    const router = useRouter();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedFilter, setSelectedFilter] = useState('All');
    const [transactions, setTransactions] = useState<UnifiedTransaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadTransactions();
    }, []);

    const loadTransactions = async () => {
        setIsLoading(true);
        try {
            const userData = await getUserData();
            if (!userData?.id) return;

            // Fetch transactions for the current year
            const dateNow = new Date();
            const start = new Date(dateNow.getFullYear(), 0, 1);
            const end = new Date(dateNow.getFullYear(), 11, 31);
            const startDateStr = start.toISOString().split('T')[0];
            const endDateStr = end.toISOString().split('T')[0];

            const [response, saleReturns] = await Promise.all([
                getAllTransactions(startDateStr, endDateStr).catch(() => ({ transactions: [] })),
                getSaleReturnsByUser(userData.id).catch(() => [])
            ]);

            const mapped: UnifiedTransaction[] = [];

            // Map regular transactions
            if (response && response.transactions) {
                response.transactions.forEach((t: AllTransactionsListDto) => {
                    const numericId = typeof t.id === 'string' ? parseInt(t.id, 10) : (typeof t.id === 'number' ? t.id : 0);
                    mapped.push({
                        id: t.id,
                        type: t.paymentMode || 'Transaction',
                        partyName: t.partyName,
                        amount: t.amount,
                        date: t.date,
                        refNo: getDisplayRefNo(t.paymentMode || 'Transaction', t.id),
                        paymentMode: t.paymentMode,
                        balance: t.balance,
                        numericId: isNaN(numericId) ? 0 : numericId
                    });
                });
            }

            // Map sale returns
            if (saleReturns && Array.isArray(saleReturns)) {
                saleReturns.forEach((sr: any) => {
                    const returnDate = sr.date ? new Date(sr.date).toISOString().split('T')[0] : null;
                    if (returnDate && returnDate >= startDateStr && returnDate <= endDateStr) {
                        const numericId = typeof sr.id === 'number' ? sr.id : (typeof sr.id === 'string' ? parseInt(sr.id, 10) : 0);
                        let createdAtValue = sr.createdAt || sr.updatedAt || null;
                        if (!createdAtValue && returnDate === new Date().toISOString().split('T')[0]) {
                            createdAtValue = new Date().toISOString();
                        }
                        mapped.push({
                            id: String(sr.id || ''),
                            type: 'SALE RETURN',
                            partyName: sr.customerName || 'Unknown Customer',
                            amount: parseFloat(String(sr.amount || 0)),
                            date: returnDate,
                            refNo: sr.refNo || String(sr.id || ''),
                            paymentMode: 'SALE RETURN',
                            balance: 0,
                            createdAt: createdAtValue,
                            numericId: isNaN(numericId) ? 0 : numericId
                        });
                    }
                });
            }

            // Sort logic (Recent First)
            mapped.sort((a, b) => {
                const dateA = new Date(a.date).getTime();
                const dateB = new Date(b.date).getTime();

                if (dateB !== dateA) {
                    return dateB - dateA;
                }

                // Fallback: Sort by ID descending (handles numeric and string)
                return String(b.id || '').localeCompare(String(a.id || ''), undefined, { numeric: true });
            });

            setTransactions(mapped);
        } catch (error) {
            console.error('Error loading transactions:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const getDisplayRefNo = (type: string, id: string | number) => {
        const sId = String(id);
        if (sId.includes('-')) return sId;
        const t = type.toUpperCase().replace(/\s+/g, '');
        if (t === 'SALE' || t === 'SALEINVOICE') return `INV-${sId}`;
        if (t === 'PAYMENTIN') return `PAYIN-${sId}`;
        if (t === 'PAYMENTOUT') return `PAYOUT-${sId}`;
        if (t === 'PURCHASE') return `PRCH-${sId}`;
        if (t === 'EXPENSE') return `EXP-${sId}`;
        if (t === 'SALERETURN') return `SR-${sId}`;
        return sId;
    };

    const getTransactionIcon = (type: string) => {
        const t = (type || "").toLowerCase();
        if (t.includes('sale') && !t.includes('return')) return "arrow-down-circle";
        if (t.includes('purchase') && !t.includes('return')) return "arrow-up-circle";
        if (t.includes('payment') && t.includes('in')) return "arrow-down-circle";
        if (t.includes('payment') && t.includes('out')) return "arrow-up-circle";
        if (t.includes('expense')) return "arrow-up-circle";
        if (t.includes('return')) return "arrow-undo-circle";
        return "swap-horizontal";
    };

    const getTransactionColor = (type: string) => {
        const t = (type || "").toLowerCase();
        if ((t.includes('sale') && !t.includes('return')) || (t.includes('payment') && t.includes('in'))) {
            return '#4CAF50';
        }
        if (t.includes('purchase') || (t.includes('payment') && t.includes('out')) || t.includes('expense') || t.includes('return')) {
            return '#D32F2F';
        }
        return '#1976d2';
    };

    const isMoneyIn = (type: string) => {
        const t = (type || "").toLowerCase();
        return (t.includes('sale') && !t.includes('return')) || (t.includes('payment') && t.includes('in'));
    };


    const filteredTransactions = useMemo(() => {
        return transactions.filter((txn) => {
            // 1. Filter by Category
            let matchesCategory = true;
            const typeLower = txn.type.toLowerCase();

            if (selectedFilter !== 'All') {
                const filterLower = selectedFilter.toLowerCase();

                if (selectedFilter === 'Sale') {
                    matchesCategory = typeLower === 'sale'; // Strict 'sale', exclude returns
                } else if (selectedFilter === 'Purchase') {
                    matchesCategory = typeLower === 'purchase';
                } else if (selectedFilter === 'Purchase Order') {
                    matchesCategory = typeLower.includes('purchase') && typeLower.includes('order');
                } else if (selectedFilter === 'Purchase Return') {
                    matchesCategory = typeLower.includes('purchase') && typeLower.includes('return');
                } else if (selectedFilter === 'Payment In') {
                    matchesCategory = typeLower.includes('payment') && typeLower.includes('in');
                } else if (selectedFilter === 'Payment Out') {
                    matchesCategory = typeLower.includes('payment') && typeLower.includes('out');
                } else if (selectedFilter === 'Sale Return') {
                    matchesCategory = typeLower.includes('return');
                } else {
                    // Fallback for simple matches like 'Expense'
                    matchesCategory = typeLower.includes(filterLower);
                }
            }

            // 2. Filter by Search (Party Name)
            const matchesSearch = txn.partyName.toLowerCase().includes(searchQuery.toLowerCase());

            return matchesCategory && matchesSearch;
        });
    }, [transactions, selectedFilter, searchQuery]);

    const getActiveFilterStyle = (filter: string) => {
        const lower = filter.toLowerCase();
        if (lower === 'sale' || lower === 'payment in' || lower === 'sale return') {
            return { backgroundColor: '#E8F5E9', borderColor: '#4CAF50', textColor: '#2E7D32' };
        }
        if (lower === 'purchase' || lower === 'purchase order' || lower === 'purchase return' || lower === 'payment out' || lower === 'expense') {
            return { backgroundColor: '#FFEBEE', borderColor: '#D32F2F', textColor: '#C62828' };
        }
        return { backgroundColor: '#fff5f5', borderColor: '#c6040a', textColor: '#c6040a' };
    };


    const renderItem = ({ item }: { item: UnifiedTransaction }) => {
        const color = getTransactionColor(item.type);
        const icon = getTransactionIcon(item.type);
        const moneyIn = isMoneyIn(item.type);

        let displayAmount = item.amount;
        if (item.type === 'SALE' || item.type === 'Sale') {
            displayAmount = item.amount * 0.995;
        }

        return (
            <TouchableOpacity
                onPress={() => {
                    const typeLower = (item.type || "").toLowerCase();
                    // Identify transaction type
                    if (typeLower.includes('sale') && !typeLower.includes('return')) {
                        console.log("[AllTransactions] Navigating to invoice with ID:", item.id);
                        // Navigate to Invoice View with ID
                        router.push({
                            pathname: "/Invoice/invoice",
                            params: { saleId: String(item.id) }
                        });
                    } else if (typeLower.includes('purchase') && !typeLower.includes('return')) {
                        // Navigate to Purchase Detail
                        router.push({
                            pathname: '/Homepage/Add_Transaction/Purchase_Transactions/Purchase_Detail',
                            params: { id: String(item.id) }
                        });
                    }
                    // Add other types here if needed (e.g. Sale Return)
                }}
                activeOpacity={0.7}
            >
                <View style={[styles.card, { borderLeftWidth: 4, borderLeftColor: color }]}>
                    <View style={styles.row}>
                        <View style={[styles.iconContainer, { backgroundColor: `${color}15` }]}>
                            <Ionicons name={icon as any} size={24} color={color} />
                        </View>
                        <View style={styles.cardContent}>
                            <Text style={styles.partyName}>{item.partyName}</Text>
                            <Text style={styles.subText}>{item.type} • {new Date(item.date).toLocaleDateString()}</Text>
                        </View>
                        <View style={styles.amountContainer}>
                            <Text style={[styles.amount, { color: moneyIn ? '#2E7D32' : '#C62828' }]}>
                                {moneyIn ? '+' : '-'} ₹{displayAmount.toFixed(2)}
                            </Text>
                            <Text style={styles.refNo}>{item.refNo}</Text>
                        </View>
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <StatusBar backgroundColor="#fff" barStyle="dark-content" />
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#000" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>All Transactions</Text>
            </View>

            <View style={styles.searchContainer}>
                <Ionicons name="search" size={20} color="#666" style={styles.searchIcon} />
                <TextInput
                    style={styles.searchInput}
                    placeholder="Search by party name..."
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    placeholderTextColor="#999"
                />
                {searchQuery.length > 0 && (
                    <TouchableOpacity onPress={() => setSearchQuery('')}>
                        <Ionicons name="close-circle" size={20} color="#999" />
                    </TouchableOpacity>
                )}
            </View>

            <View style={styles.filterContainer}>
                <FlatList
                    data={FILTER_CATEGORIES}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.filterList}
                    keyExtractor={(item) => item}
                    renderItem={({ item }) => {
                        const isActive = selectedFilter === item;
                        const activeStyle = isActive ? getActiveFilterStyle(item) : null;

                        return (
                            <TouchableOpacity
                                style={[
                                    styles.filterChip,
                                    isActive && {
                                        backgroundColor: activeStyle?.backgroundColor,
                                        borderColor: activeStyle?.borderColor
                                    },
                                ]}
                                onPress={() => setSelectedFilter(item)}
                            >
                                <Text
                                    style={[
                                        styles.filterText,
                                        isActive && {
                                            color: activeStyle?.textColor,
                                            fontWeight: '600'
                                        },
                                    ]}
                                >
                                    {item}
                                </Text>
                            </TouchableOpacity>
                        );
                    }}
                />
            </View>

            {isLoading ? (
                <View style={styles.centerContainer}>
                    <ActivityIndicator size="large" color="#c6040a" />
                </View>
            ) : (
                <FlatList
                    data={filteredTransactions}
                    keyExtractor={(item, index) => `${item.id}-${index}`}
                    renderItem={renderItem}
                    contentContainerStyle={styles.listContent}
                    ListEmptyComponent={
                        <View style={styles.emptyContainer}>
                            <Ionicons name="documents-outline" size={64} color="#ccc" />
                            <Text style={styles.emptyText}>No transactions found</Text>
                        </View>
                    }
                />
            )}
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    backButton: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    searchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        margin: 16,
        paddingHorizontal: 12,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: '#ddd',
        height: 48,
    },
    searchIcon: {
        marginRight: 8,
    },
    searchInput: {
        flex: 1,
        fontSize: 16,
        color: '#000',
    },
    filterContainer: {
        paddingVertical: 12,
    },
    filterList: {
        paddingHorizontal: 16,
    },
    filterChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#ffffff',
        marginRight: 8,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    activeFilterChip: {
        backgroundColor: '#fff5f5',
        borderColor: '#c6040a',
    },
    filterText: {
        fontSize: 14,
        color: '#666',
    },
    activeFilterText: {
        color: '#c6040a',
        fontWeight: '600',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        elevation: 3,
    },
    row: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    cardContent: {
        flex: 1,
    },
    partyName: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
        color: '#333',
    },
    subText: {
        fontSize: 12,
        color: '#666',
    },
    amountContainer: {
        alignItems: 'flex-end',
    },
    amount: {
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    refNo: {
        fontSize: 10,
        color: '#999',
    },
    emptyContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        paddingTop: 64,
    },
    emptyText: {
        marginTop: 16,
        fontSize: 16,
        color: '#999',
    },
});
