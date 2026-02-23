import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity } from 'react-native';
import {
    getWalletInstallments,
    getWalletEntries,
    WalletInstallmentDTO,
    WalletEntryDTO,
    getLoanRequests
} from '../../../services/walletService';
import { getInvoice } from '../../../services/invoice';
import { Ionicons } from '@expo/vector-icons';
import { getUserData } from '../../../utils/auth';
import { mapInstallmentToInvoiceData } from '../../../utils/invoiceGenerator';

import { useRouter } from 'expo-router';

type CombinedHistoryItem = {
    id: string; // Composite ID
    type: 'INSTALLMENT' | 'COMMISSION';
    date: Date;
    amount: number;
    description: string;
    reference: string;
    status?: string;
    invoiceId?: number;
};

export const CommissionHistory = () => {
    const router = useRouter(); // Initialize router
    const [history, setHistory] = useState<CombinedHistoryItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        loadHistory();
    }, []);

    const loadHistory = async () => {
        setLoading(true);
        setError(null);
        try {
            // Use allSettled to allow partial success
            const [installmentsResult, entriesResult] = await Promise.allSettled([
                getWalletInstallments(),
                getWalletEntries()
            ]);

            const combined: CombinedHistoryItem[] = [];

            // Handle Installments
            if (installmentsResult.status === 'fulfilled') {
                const installments = installmentsResult.value;
                if (Array.isArray(installments)) {
                    // Backend already returns filtered data for the current user
                    installments.forEach(inst => {
                        if (inst && inst.installmentId) {
                            combined.push({
                                id: `INST-${inst.installmentId}`,
                                type: 'INSTALLMENT',
                                date: new Date(inst.dueDate),
                                amount: inst.amount || (inst as any).emiAmount || 0,
                                description: `Installment #${inst.installmentNumber}`,
                                reference: `Loan #${inst.loanId}`,
                                status: inst.status
                            });
                        }
                    });
                }
            } else {
                console.error('Failed to load installments:', installmentsResult.reason);
            }

            // Handle Entries (Commissions)
            if (entriesResult.status === 'fulfilled') {
                const entries = entriesResult.value;
                if (Array.isArray(entries)) {
                    // Backend already returns filtered data for the current user
                    entries.forEach(entry => {
                        if (entry && entry.id) {
                            combined.push({
                                id: `ENTRY-${entry.id}`,
                                type: 'COMMISSION',
                                date: new Date(entry.createdAt),
                                amount: entry.amount,
                                description: entry.description || 'Commission',
                                reference: entry.referenceId,
                                status: 'COMPLETED',
                                invoiceId: entry.invoiceId
                            });
                        }
                    });
                }
            } else {
                console.error('Failed to load entries:', entriesResult.reason);
            }

            // If both failed, set error state
            if (installmentsResult.status === 'rejected' && entriesResult.status === 'rejected') {
                setError('Failed to load history data. Please check your connection.');
            }

            // Sort by date descending
            combined.sort((a, b) => b.date.getTime() - a.date.getTime());

            setHistory(combined);
        } catch (error) {
            console.error('Critical error in commission history:', error);
            setError('An unexpected error occurred.');
        } finally {
            setLoading(false);
        }
    };

    const handlePress = async (item: CombinedHistoryItem) => {
        if (item.invoiceId) {
            try {
                const invoiceDetails = await getInvoice(item.invoiceId);

                router.push({
                    pathname: '/Invoice/invoice',
                    params: { invoice: JSON.stringify(invoiceDetails) }
                });
            } catch (error) {
                console.error("Failed to fetch invoice details", error);
                // Optional: alert user
            }
        } else if (item.type === 'INSTALLMENT') {
            // Extract ID from combined ID "INST-123"
            const installmentId = parseInt(item.id.replace('INST-', ''));

            try {
                // We need userId to fetch loans.
                const userData = await getUserData();
                if (!userData || !userData.id) {
                    console.error("User not found");
                    return;
                }

                // Fetch all loan requests to find the specific loan and installment
                const loans = await getLoanRequests(userData.id);

                // Find the loan that contains this installment
                let foundLoan: any = null;
                let foundInstallment: any = null;

                for (const loan of loans) {
                    if (loan.installments) {
                        // Use loose equality (==) to match string/number ID mismatch
                        const inst = loan.installments.find((i: any) => i.installmentId == installmentId);
                        if (inst) {
                            foundLoan = loan;
                            foundInstallment = inst;
                            break;
                        }
                    }
                }

                if (foundLoan && foundInstallment) {
                    const invoiceData = mapInstallmentToInvoiceData(
                        foundInstallment,
                        foundLoan,
                        "Retail Billing Credit", // System Name
                        "credit@retailbilling.com"
                    );

                    router.push({
                        pathname: '/Invoice/invoice',
                        params: { invoiceData: JSON.stringify(invoiceData) }
                    });
                } else {
                    console.error("Loan or Installment details not found");
                }

            } catch (error) {
                console.error("Failed to process installment details", error);
            }
        }
    };

    const renderItem = ({ item }: { item: CombinedHistoryItem }) => {
        const isDeduction = item.type === 'COMMISSION' || item.type === 'INSTALLMENT';
        const iconName = item.type === 'COMMISSION' ? "cash-outline" : "calendar-outline";
        const iconColor = item.type === 'COMMISSION' ? "#FF9800" : "#2196F3";
        const bgColor = item.type === 'COMMISSION' ? "#FFF3E0" : "#E3F2FD";
        const amountPrefix = isDeduction ? "-" : "";
        const amountColor = isDeduction ? "#F44336" : "#333";

        return (
            <TouchableOpacity
                style={styles.card}
                onPress={() => handlePress(item)}
                disabled={!item.invoiceId && item.type !== 'INSTALLMENT'}
            >
                <View style={[styles.iconContainer, { backgroundColor: bgColor }]}>
                    <Ionicons name={iconName} size={24} color={iconColor} />
                </View>

                <View style={styles.details}>
                    <View style={styles.row}>
                        <Text style={styles.type} numberOfLines={1}>{item.description}</Text>
                        <Text style={[styles.amount, { color: amountColor }]}>{amountPrefix}₹{item.amount.toFixed(2)}</Text>
                    </View>

                    <View style={styles.row}>
                        <Text style={styles.date}>{item.date.toLocaleDateString()} {item.status && <Text style={styles.status}>• {item.status}</Text>}</Text>
                    </View>

                    {/* Meta Row: Invoice or Reference */}
                    <View style={styles.metaRow}>
                        {item.invoiceId ? (
                            <Text style={styles.invoiceNumber}>Invoice #{item.invoiceId}</Text>
                        ) : (
                            item.reference ? <Text style={styles.invoice} numberOfLines={1}>{item.reference}</Text> : null
                        )}
                        {(item.invoiceId || item.type === 'INSTALLMENT') && <Ionicons name="chevron-forward" size={16} color="#000" />}
                    </View>
                </View>
            </TouchableOpacity>
        );
    };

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
                <Text style={styles.emptyText}>No History Found</Text>
            </View>
        );
    }

    return (
        <FlatList
            data={history}
            renderItem={renderItem}
            keyExtractor={(item) => item.id}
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
    status: {
        fontSize: 12,
        fontWeight: '500',
        color: '#666',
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
