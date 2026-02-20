import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, ActivityIndicator, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

// --- MOCK DATA ---
const MOCK_HISTORY = [
    {
        id: 'LN-10234',
        requestId: 'REQ-77821',
        amount: 50000,
        requestDate: '2026-01-10',
        actionDate: '2026-01-14', // Approved Date
        status: 'APPROVED',
    },
    {
        id: 'LN-10235',
        requestId: 'REQ-77822',
        amount: 30000,
        requestDate: '2026-01-15',
        actionDate: '2026-01-16', // Rejected Date
        status: 'REJECTED',
    },
    {
        id: 'LN-10236',
        requestId: 'REQ-77823',
        amount: 75000,
        requestDate: '2026-01-18',
        actionDate: null, // Pending
        status: 'ON_HOLD',
    }
];

// --- Tracker Component ---
const StatusTracker = ({ status, compact = false }: { status: string, compact?: boolean }) => {
    const steps = [
        { title: 'Loan Requested', index: 0 },
        { title: 'Under Review', index: 1 },
        { title: 'Admin Decision', index: 2 },
        { title: 'Final Status', index: 3 },
    ];

    let currentStepIndex = 1; // Default for Pending
    let isApproved = false;
    let isRejected = false;
    let isOnHold = false;
    let isPending = false;

    // Normalize status
    const normalizedStatus = status?.toUpperCase() || 'PENDING';

    if (normalizedStatus === 'ACCEPTED' || normalizedStatus === 'APPROVED') {
        currentStepIndex = 3;
        isApproved = true;
    } else if (normalizedStatus === 'COMPLETED') {
        currentStepIndex = 3;
        isApproved = true; // Treat as approved/finished for now
    } else if (normalizedStatus === 'REJECTED') {
        currentStepIndex = 3;
        isRejected = true;
    } else if (normalizedStatus === 'ONHOLD' || normalizedStatus === 'ON_HOLD') {
        currentStepIndex = 2; // Active at "Admin Decision" - on hold
        isOnHold = true;
    } else {
        // PENDING
        currentStepIndex = 1; // Active at "Under Review"
        isPending = true;
    }

    if (compact) {
        return (
            <View style={{ width: 120, height: 20, justifyContent: 'center' }}>
                {/* Base Line */}
                <View style={{ position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: '#E2E8F0' }} />
                {/* Fill Line */}
                <View style={{
                    position: 'absolute',
                    left: 0,
                    height: 2,
                    backgroundColor: (isApproved || normalizedStatus === 'COMPLETED') ? '#16A34A' : (isRejected ? '#CBD5E1' : (isOnHold ? '#D97706' : '#c6040a')),
                    width: isRejected ? '66%' : `${(currentStepIndex / (steps.length - 1)) * 100}%`
                }} />

                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    {steps.map((_, i) => {
                        const isCompleted = i < currentStepIndex;
                        const isActive = i === currentStepIndex;
                        const isLast = i === steps.length - 1;

                        let dotColor = '#fff';
                        let borderColor = '#E2E8F0';

                        if (isLast) {
                            if (isApproved || normalizedStatus === 'COMPLETED') { dotColor = '#16A34A'; borderColor = '#16A34A'; }
                            else if (isRejected) { dotColor = '#DC2626'; borderColor = '#DC2626'; }
                        } else if (isCompleted || (isActive && (isApproved || isRejected))) {
                            dotColor = (isApproved || normalizedStatus === 'COMPLETED') ? '#16A34A' : '#c6040a';
                            borderColor = dotColor;
                        } else if (isActive) {
                            if (isOnHold) {
                                dotColor = '#fff';
                                borderColor = '#D97706'; // Orange for on hold
                            } else {
                                dotColor = '#fff';
                                borderColor = '#c6040a'; // Red for pending
                            }
                        }

                        return (
                            <View key={i} style={{
                                width: 8, height: 8, borderRadius: 4,
                                backgroundColor: dotColor,
                                borderWidth: 1, borderColor: borderColor
                            }} />
                        );
                    })}
                </View>
            </View>
        );
    }

    return (
        <View style={styles.trackerContainer}>
            {/* Base Line */}
            <View style={styles.trackerLineBase} />

            {/* Fill Line */}
            <View style={[
                styles.trackerLineFill,
                {
                    width: isRejected ? '66%' : `${(currentStepIndex / (steps.length - 1)) * 100}%`,
                    backgroundColor: (isApproved || normalizedStatus === 'COMPLETED') ? '#16A34A' : (isRejected ? '#CBD5E1' : (isOnHold ? '#D97706' : '#c6040a'))
                }
            ]} />

            <View style={styles.stepsRow}>
                {steps.map((step, i) => {
                    // Logic for visual state
                    const isCompleted = i < currentStepIndex;
                    const isActive = i === currentStepIndex;
                    const isLast = i === steps.length - 1;

                    // Final Step Logic
                    if (isLast) {
                        if (isApproved || normalizedStatus === 'COMPLETED') {
                            return (
                                <View key={i} style={styles.stepWrapper}>
                                    <View style={[styles.stepDot, styles.stepDotSuccess]}>
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    </View>
                                    <Text style={styles.stepLabelCompleted}>{normalizedStatus === 'COMPLETED' ? 'Completed' : step.title}</Text>
                                </View>
                            );
                        }
                        if (isRejected) {
                            return (
                                <View key={i} style={styles.stepWrapper}>
                                    <View style={[styles.stepDot, styles.stepDotError]}>
                                        <Ionicons name="close" size={12} color="#fff" />
                                    </View>
                                    <Text style={styles.stepLabelError}>{step.title}</Text>
                                </View>
                            );
                        }
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, styles.stepDotFuture]} />
                                <Text style={styles.stepLabel}>{step.title}</Text>
                            </View>
                        );
                    }

                    // Normal Steps
                    if (isCompleted || (isActive && (isApproved || isRejected))) {
                        // Completed steps for approved/rejected
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, (isApproved || normalizedStatus === 'COMPLETED') ? styles.stepDotSuccess : styles.stepDotCompleted]}>
                                    {(isApproved || normalizedStatus === 'COMPLETED') ? (
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    ) : (
                                        <View style={styles.stepDotInner} />
                                    )}
                                </View>
                                <Text style={styles.stepLabelCompleted}>{step.title}</Text>
                            </View>
                        );
                    }

                    if (isActive) {
                        // Current Active Step (for Pending/OnHold)
                        const activeColor = isOnHold ? '#D97706' : '#c6040a';
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, { borderColor: activeColor }]}>
                                    <View style={[styles.stepDotInner, { backgroundColor: activeColor }]} />
                                </View>
                                <Text style={[styles.stepLabelActive, { color: activeColor }]}>{step.title}</Text>
                            </View>
                        );
                    }

                    // Future
                    return (
                        <View key={i} style={styles.stepWrapper}>
                            <View style={[styles.stepDot, styles.stepDotFuture]} />
                            <Text style={styles.stepLabel}>{step.title}</Text>
                        </View>
                    );
                })}
            </View>

            {/* Status Text Below Tracker */}
            <View style={styles.statusResultContainer}>
                {(isApproved && normalizedStatus !== 'COMPLETED') && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#16A34A' }]}>Loan Approved</Text>
                        <Text style={styles.finalStatusDesc}>Funds have been added to your wallet.</Text>
                    </>
                )}
                {normalizedStatus === 'COMPLETED' && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#16A34A' }]}>Loan Completed</Text>
                        <Text style={styles.finalStatusDesc}>This loan has been fully repaid.</Text>
                    </>
                )}
                {isRejected && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#DC2626' }]}>Loan Rejected</Text>
                        <Text style={styles.finalStatusDesc}>Based on internal policy criteria.</Text>
                    </>
                )}
                {isOnHold && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#D97706' }]}>Loan On Hold</Text>
                        <Text style={styles.finalStatusDesc}>Your application is currently on hold by admin.</Text>
                    </>
                )}
                {isPending && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#64748B' }]}>Awaiting Admin Review</Text>
                        <Text style={styles.finalStatusDesc}>Your application is under review by the admin team.</Text>
                    </>
                )}
            </View>
        </View>
    );
};

import { useFocusEffect } from '@react-navigation/native';
import { getLoanRequests, InstallmentDTO } from '../../services/walletService';
import { getUserData } from '../../utils/auth';
import { getKycStatus } from '../../services/kycService';
import { getKycState } from '../../utils/kycState';

// ... (retain StatusTracker component)

// Loan history type matching backend response
interface LoanHistoryItem {
    id: number;
    loanId: number;
    requestId: string;
    amount: number;
    requestedAmount?: number;
    approvedAmount?: number | null;
    requestDate: string;
    actionDate: string | null;
    status: string;
    remarks?: string | null;
    rejectionReason?: string | null;
    adminMessage?: string | null;
    tenureMonths?: number;
    installments?: InstallmentDTO[];
}

export default function CreditWalletHome() {
    const { openLoanId } = useLocalSearchParams();
    const [loanHistory, setLoanHistory] = useState<LoanHistoryItem[]>([]);
    const [selectedLoan, setSelectedLoan] = useState<LoanHistoryItem | null>(null);
    const [loading, setLoading] = useState(true);
    const [creditBalance, setCreditBalance] = useState(0);
    const [kycGatePassed, setKycGatePassed] = useState(false);

    // Credit/Loan requires completed KYC
    React.useEffect(() => {
        let cancelled = false;
        getKycStatus()
            .then((status) => {
                if (cancelled) return;
                if (getKycState(status) !== 'COMPLETED') {
                    router.replace('/KYC/overview');
                } else {
                    setKycGatePassed(true);
                }
            })
            .catch(() => {
                if (!cancelled) router.replace('/KYC/overview');
            });
        return () => { cancelled = true; };
    }, []);

    const loadData = async () => {
        try {
            // setLoading(true); // Don't show full loading spinner on background refresh
            const userData = await getUserData();
            if (userData?.id) {
                const loans = await getLoanRequests(userData.id);

                // Frontend Logic: Find active/approved loan for balance
                // Check case-insensitive and handle safety
                const activeLoan = (loans || []).reverse().find((l: any) => { // Reverse to find most recent? logic seems to just pick first active
                    const status = l.status ? l.status.toUpperCase() : '';
                    return status === 'APPROVED' || status === 'ACTIVE' || status === 'ACCEPTED';
                });

                if (activeLoan) {
                    const balance = activeLoan.approvedAmount || activeLoan.amount || 0;
                    setCreditBalance(balance);
                } else {
                    setCreditBalance(0);
                }

                // Map to LoanHistoryItem format
                const history: LoanHistoryItem[] = (loans || []).map((loan: any) => {
                    const adminMessage = loan.adminMessage || null;
                    const rejectionReason = loan.rejectionReason || null;
                    const remarks = loan.remarks || adminMessage || rejectionReason || null;

                    return {
                        id: loan.id || loan.loanId || 0,
                        loanId: loan.loanId || loan.id || 0,
                        requestId: `REQ${loan.id || loan.loanId || 0}`,
                        amount: loan.approvedAmount || loan.requestedAmount || loan.amount || 0,
                        requestedAmount: loan.requestedAmount || loan.amount,
                        approvedAmount: loan.approvedAmount,
                        requestDate: loan.createdAt || new Date().toISOString(),
                        actionDate: (loan.status === 'APPROVED' || loan.status === 'REJECTED' || loan.status === 'COMPLETED')
                            ? (loan.approvedAt || loan.updatedAt || loan.createdAt || null)
                            : null,
                        status: loan.status,
                        remarks: remarks,
                        rejectionReason: rejectionReason,
                        adminMessage: adminMessage,
                        tenureMonths: loan.tenureMonths,
                        installments: loan.installments
                    };
                });
                // Sort by date descending
                history.sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
                setLoanHistory(history);
            }
        } catch (error) {
            console.error('Error loading loan history:', error);
        } finally {
            setLoading(false);
        }
    };

    // Initial Load
    React.useEffect(() => {
        if (kycGatePassed) {
            setLoading(true);
            loadData();
        }
    }, [kycGatePassed]);

    // Polling
    useFocusEffect(
        React.useCallback(() => {
            if (!kycGatePassed) return;

            // Initial load on focus (already handled by useEffect but safe to ensure fresh data)
            loadData();

            const intervalId = setInterval(loadData, 30000); // 30s poll
            return () => clearInterval(intervalId);
        }, [kycGatePassed])
    );

    // Auto-open loan details if navigated with ID
    React.useEffect(() => {
        if (openLoanId && loanHistory.length > 0) {
            const targetId = Array.isArray(openLoanId) ? Number(openLoanId[0]) : Number(openLoanId);
            const targetLoan = loanHistory.find(l => l.loanId === targetId || l.id === targetId);
            if (targetLoan) {
                setSelectedLoan(targetLoan);
            }
        }
    }, [openLoanId, loanHistory]);

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'APPROVED': return '#16A34A'; // Green
            case 'REJECTED': return '#DC2626'; // Red
            case 'ONHOLD':
            case 'ON_HOLD': return '#D97706'; // Orange
            case 'PENDING': return '#64748B'; // Gray
            case 'COMPLETED': return '#16A34A'; // Green
            default: return '#64748B';
        }
    };

    const getStatusLabel = (status: string) => {
        switch (status) {
            case 'APPROVED': return 'Approved';
            case 'REJECTED': return 'Rejected';
            case 'ONHOLD':
            case 'ON_HOLD': return 'On Hold';
            case 'PENDING': return 'Pending';
            case 'COMPLETED': return 'Completed';
            default: return status;
        }
    };

    const formatDate = (dateString: string | null) => {
        if (!dateString) return '-';
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
    };

    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = React.useCallback(async () => {
        setRefreshing(true);
        await loadData();
        setRefreshing(false);
    }, []);

    if (!kycGatePassed) {
        return (
            <SafeAreaView style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
                <ActivityIndicator size="large" color="#c6040a" />
                <Text style={{ marginTop: 12, fontSize: 14, color: '#64748B' }}>Checking access…</Text>
            </SafeAreaView>
        );
    }

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Credit Wallet</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView
                contentContainerStyle={[styles.content, { flexGrow: 1 }]}
                showsVerticalScrollIndicator={false}
                refreshControl={
                    <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#c6040a']} />
                }
            >

                {/* Balance Card */}
                <View style={styles.balanceCard}>
                    <View>
                        <Text style={styles.balanceLabel}>Approved Credit Amount</Text>
                        <Text style={styles.balanceValue}>₹{creditBalance.toLocaleString('en-IN')}</Text>
                    </View>
                    <View style={styles.balanceIcon}>
                        <Ionicons name="wallet-outline" size={28} color="#c6040a" />
                    </View>
                </View>

                {/* 1. Request Loan Button (Top) */}
                <TouchableOpacity
                    style={styles.mainButton}
                    onPress={() => router.push('/Loan/request')}
                    activeOpacity={0.9}
                >
                    <LinearGradient
                        colors={['#c6040a', '#b91c1c']}
                        style={styles.gradientBg}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                    >
                        <Text style={styles.mainButtonText}>Request Loan</Text>
                        <Ionicons name="add-circle-outline" size={24} color="#fff" style={{ marginLeft: 8 }} />
                    </LinearGradient>
                </TouchableOpacity>


                {/* 2. Loan History List */}
                <Text style={styles.sectionTitle}>Loan History</Text>
                {loading ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={{ marginTop: 12, color: '#64748B', fontSize: 14 }}>Loading loan history...</Text>
                    </View>
                ) : loanHistory.length === 0 ? (
                    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 40 }}>
                        <Ionicons name="document-text-outline" size={48} color="#CBD5E1" />
                        <Text style={{ marginTop: 12, color: '#64748B', fontSize: 14 }}>No loan history found</Text>
                    </View>
                ) : (
                    <View style={styles.listContent}>
                        {loanHistory.map((loan) => (
                            <TouchableOpacity
                                key={loan.requestId}
                                style={styles.card}
                                onPress={() => setSelectedLoan(loan)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.cardHeader}>
                                    <View style={{ flex: 1 }}>
                                        <Text style={styles.amount}>₹{loan.amount.toLocaleString('en-IN')}</Text>
                                    </View>
                                    <View style={[styles.statusBadge, { backgroundColor: getStatusColor(loan.status) + '15' }]}>
                                        <Text style={[styles.statusText, { color: getStatusColor(loan.status) }]}>
                                            {getStatusLabel(loan.status)}
                                        </Text>
                                    </View>
                                </View>
                                <View style={{ marginTop: 12, alignItems: 'flex-end' }}>
                                    <StatusTracker status={loan.status} compact={true} />
                                </View>

                                <View style={styles.cardRow}>
                                    <Text style={styles.label}>Req: {formatDate(loan.requestDate)}</Text>
                                    {(loan.status === 'APPROVED' || loan.status === 'REJECTED' || loan.status === 'COMPLETED') && (
                                        <Text style={styles.label}>
                                            {loan.status === 'APPROVED' ? 'Approved' : (loan.status === 'COMPLETED' ? 'Completed' : 'Rejected')}: {formatDate(loan.actionDate)}
                                        </Text>
                                    )}
                                </View>

                                <View style={styles.cardRow}>
                                    <Text style={styles.subLabel}>ID: {loan.id}</Text>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Modal */}
            <Modal
                visible={!!selectedLoan}
                animationType="slide"
                transparent={true}
                onRequestClose={() => setSelectedLoan(null)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>Loan Details</Text>
                            <TouchableOpacity onPress={() => setSelectedLoan(null)} style={styles.closeButton}>
                                <Ionicons name="close" size={24} color="#64748B" />
                            </TouchableOpacity>
                        </View>

                        {selectedLoan && (
                            <ScrollView showsVerticalScrollIndicator={false}>
                                {/* Info Table */}
                                <View style={styles.detailBox}>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Loan Amount</Text>
                                        <Text style={styles.dValue}>₹{selectedLoan.amount.toLocaleString('en-IN')}</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Duration</Text>
                                        <Text style={styles.dValue}>{selectedLoan.tenureMonths || '-'} Months</Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Status</Text>
                                        <Text style={[styles.dValue, { color: getStatusColor(selectedLoan.status) }]}>
                                            {getStatusLabel(selectedLoan.status)}
                                        </Text>
                                    </View>
                                    <View style={styles.detailRow}>
                                        <Text style={styles.dLabel}>Request Date</Text>
                                        <Text style={styles.dValue}>{formatDate(selectedLoan.requestDate)}</Text>
                                    </View>

                                    {(selectedLoan.status === 'APPROVED' || selectedLoan.status === 'REJECTED' || selectedLoan.status === 'COMPLETED') && (
                                        <View style={styles.detailRow}>
                                            <Text style={styles.dLabel}>
                                                {selectedLoan.status === 'APPROVED' ? 'Approved Date' : (selectedLoan.status === 'COMPLETED' ? 'Completed Date' : 'Rejected Date')}
                                            </Text>
                                            <Text style={styles.dValue}>{formatDate(selectedLoan.actionDate)}</Text>
                                        </View>
                                    )}

                                    <View style={[styles.detailRow, { borderBottomWidth: 0 }]}>
                                        <Text style={styles.dLabel}>Loan ID</Text>
                                        <Text style={styles.dValue}>{selectedLoan.id}</Text>
                                    </View>
                                    <View style={[styles.detailRow, { borderBottomWidth: 0, paddingTop: 0 }]}>
                                        <Text style={styles.dLabel}>Request ID</Text>
                                        <Text style={styles.dValue}>{selectedLoan.requestId}</Text>
                                    </View>

                                    {selectedLoan.status === 'APPROVED' && selectedLoan.adminMessage && (
                                        <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 8 }]}>
                                            <Text style={[styles.dLabel, { marginBottom: 4 }]}>Admin Message</Text>
                                            <Text style={[styles.dValue, { fontSize: 13, color: '#059669', fontStyle: 'italic' }]}>
                                                {selectedLoan.adminMessage}
                                            </Text>
                                        </View>
                                    )}

                                    {selectedLoan.status === 'REJECTED' && selectedLoan.rejectionReason && (
                                        <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 8 }]}>
                                            <Text style={[styles.dLabel, { marginBottom: 4 }]}>Rejection Reason</Text>
                                            <Text style={[styles.dValue, { fontSize: 13, color: '#DC2626', fontStyle: 'italic' }]}>
                                                {selectedLoan.rejectionReason}
                                            </Text>
                                        </View>
                                    )}

                                    {(selectedLoan.status === 'ONHOLD' || selectedLoan.status === 'ON_HOLD') && selectedLoan.adminMessage && (
                                        <View style={[styles.detailRow, { borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 12, marginTop: 8 }]}>
                                            <Text style={[styles.dLabel, { marginBottom: 4 }]}>Admin Message</Text>
                                            <Text style={[styles.dValue, { fontSize: 13, color: '#D97706', fontStyle: 'italic' }]}>
                                                {selectedLoan.adminMessage}
                                            </Text>
                                        </View>
                                    )}
                                </View>

                                {/* Visuals */}
                                <View style={styles.visualSection}>
                                    {selectedLoan.status === 'APPROVED' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="checkmark-circle" size={56} color="#16A34A" />
                                            <Text style={[styles.resultText, { color: '#16A34A' }]}>Loan Approved</Text>
                                            <Text style={styles.resultDesc}>Funds have been added to your wallet.</Text>
                                        </View>
                                    )}
                                    {selectedLoan.status === 'COMPLETED' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="checkmark-done-circle" size={56} color="#16A34A" />
                                            <Text style={[styles.resultText, { color: '#16A34A' }]}>Loan Completed</Text>
                                            <Text style={styles.resultDesc}>This loan has been fully repaid.</Text>
                                        </View>
                                    )}
                                    {selectedLoan.status === 'REJECTED' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="alert-circle" size={56} color="#DC2626" />
                                            <Text style={[styles.resultText, { color: '#DC2626' }]}>Loan Rejected</Text>
                                            <Text style={styles.resultDesc}>Based on internal policy criteria.</Text>
                                        </View>
                                    )}
                                    {(selectedLoan.status === 'ONHOLD' || selectedLoan.status === 'ON_HOLD') && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="pause-circle" size={56} color="#D97706" />
                                            <Text style={[styles.resultText, { color: '#D97706' }]}>Loan On Hold</Text>
                                            <Text style={styles.resultDesc}>Your application is currently on hold by admin.</Text>
                                        </View>
                                    )}
                                    {selectedLoan.status === 'PENDING' && (
                                        <View style={styles.resultContainer}>
                                            <Ionicons name="time-outline" size={56} color="#64748B" />
                                            <Text style={[styles.resultText, { color: '#64748B' }]}>Awaiting Admin Review</Text>
                                            <Text style={styles.resultDesc}>Your application is under review by the admin team. You will be notified once a decision is made.</Text>
                                        </View>
                                    )}
                                </View>

                                {/* Repayment Schedule */}
                                {(selectedLoan.status === 'APPROVED' || selectedLoan.status === 'COMPLETED' || selectedLoan.status === 'ACTIVE') && (
                                    <View style={styles.scheduleContainer}>
                                        <Text style={styles.scheduleTitle}>Repayment Schedule</Text>
                                        <View style={styles.scheduleHeader}>
                                            <Text style={[styles.colMonth, styles.headerText, { flex: 0.8 }]}>#</Text>
                                            <Text style={[styles.colAmount, styles.headerText]}>Amount</Text>
                                            <Text style={[styles.colDate, styles.headerText]}>Due Date</Text>
                                            <Text style={[styles.colStatus, styles.headerText, { flex: 1.2, textAlign: 'right' }]}>Status</Text>
                                        </View>
                                        {(() => {
                                            if (selectedLoan.installments && selectedLoan.installments.length > 0) {
                                                return selectedLoan.installments.map((inst, i) => {
                                                    const isPaid = inst.status === 'PAID';
                                                    return (
                                                        <View key={inst.installmentId || i} style={styles.scheduleRow}>
                                                            <Text style={[styles.colMonth, { flex: 0.8 }]}>{inst.installmentNumber}</Text>
                                                            <Text style={styles.colAmount}>₹{inst.emiAmount.toLocaleString('en-IN')}</Text>
                                                            <Text style={styles.colDate}>
                                                                {inst.dueDate ? new Date(inst.dueDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '-'}
                                                            </Text>
                                                            <Text style={[styles.colStatus, { flex: 1.2, textAlign: 'right', fontWeight: '600', color: isPaid ? '#16A34A' : (inst.status === 'OVERDUE' ? '#DC2626' : '#64748B') }]}>
                                                                {inst.status}
                                                            </Text>
                                                        </View>
                                                    );
                                                });
                                            }
                                            // Fallback
                                            const principal = selectedLoan.approvedAmount || selectedLoan.amount;
                                            const duration = selectedLoan.tenureMonths || 12;
                                            const startDate = selectedLoan.actionDate ? new Date(selectedLoan.actionDate) : new Date();
                                            const effectiveDuration = duration > 0 ? duration : 12;
                                            const emiAmount = Math.ceil(principal / effectiveDuration);
                                            return Array.from({ length: effectiveDuration }).map((_, i) => {
                                                const monthNum = i + 1;
                                                const dueDate = new Date(startDate);
                                                dueDate.setMonth(startDate.getMonth() + monthNum);
                                                return (
                                                    <View key={i} style={styles.scheduleRow}>
                                                        <Text style={[styles.colMonth, { flex: 0.8 }]}>{monthNum}</Text>
                                                        <Text style={styles.colAmount}>₹{emiAmount.toLocaleString('en-IN')}</Text>
                                                        <Text style={styles.colDate}>{dueDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}</Text>
                                                        <Text style={[styles.colStatus, { flex: 1.2, textAlign: 'right', color: '#64748B' }]}>PENDING</Text>
                                                    </View>
                                                );
                                            });
                                        })()}
                                    </View>
                                )}

                                <View style={{ marginTop: 24, width: '100%' }}>
                                    <Text style={styles.trackerTitle}>Application Status</Text>
                                    <StatusTracker status={selectedLoan.status} />
                                </View>
                                <View style={{ height: 40 }} />
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>

        </SafeAreaView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#0F172A',
    },
    backButton: {
        padding: 8,
    },
    content: {
        flex: 1,
        padding: 16,
    },

    // Balance Card
    balanceCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 3,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    balanceLabel: {
        fontSize: 14,
        color: '#64748B',
        fontWeight: '600',
        marginBottom: 4,
    },
    balanceValue: {
        fontSize: 24,
        color: '#0F172A',
        fontWeight: '700',
    },
    balanceIcon: {
        width: 48,
        height: 48,
        borderRadius: 24,
        backgroundColor: '#FEF2F2',
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Main Button
    mainButton: {
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 24,
        shadowColor: '#c6040a',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
        elevation: 4,
    },
    gradientBg: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 16,
    },
    mainButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
    },

    // List
    sectionTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#334155',
        marginBottom: 12,
        marginLeft: 4,
    },
    listContent: {
        paddingBottom: 40,
        gap: 12,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 16,
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
        borderWidth: 1,
        borderColor: '#F1F5F9',
    },
    cardHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 8,
    },
    amount: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
    },
    statusBadge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    cardRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    label: {
        fontSize: 12,
        color: '#64748B',
    },
    subLabel: {
        fontSize: 11,
        color: '#94A3B8',
    },

    // Modal
    modalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(15, 23, 42, 0.6)',
        justifyContent: 'flex-end',
    },
    modalContent: {
        backgroundColor: '#fff',
        borderTopLeftRadius: 24,
        borderTopRightRadius: 24,
        padding: 24,
        paddingBottom: 40,
        minHeight: 500,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    modalTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#0F172A',
    },
    closeButton: {
        padding: 4,
        backgroundColor: '#F1F5F9',
        borderRadius: 20,
    },
    detailBox: {
        backgroundColor: '#F8FAFC',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        paddingVertical: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#E2E8F0',
    },
    dLabel: {
        fontSize: 13,
        color: '#64748B',
    },
    dValue: {
        fontSize: 14,
        fontWeight: '600',
        color: '#0F172A',
    },

    // Visuals
    visualSection: {
        alignItems: 'center',
        paddingTop: 10,
    },
    resultContainer: {
        alignItems: 'center',
    },
    resultText: {
        fontSize: 18,
        fontWeight: '700',
        marginTop: 12,
    },
    resultDesc: {
        fontSize: 14,
        color: '#64748B',
        marginTop: 4,
    },
    trackerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0F172A',
        marginBottom: 20,
        alignSelf: 'flex-start',
        width: '100%',
    },

    // Tracker
    trackerContainer: {
        width: '100%',
        paddingHorizontal: 0,
    },
    trackerLineBase: {
        position: 'absolute',
        top: 9,
        left: 20,
        right: 20,
        height: 2,
        backgroundColor: '#E2E8F0',
    },
    trackerLineFill: {
        position: 'absolute',
        top: 9,
        left: 20,
        height: 2,
        backgroundColor: '#c6040a',
        zIndex: 1,
    },
    stepsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: '100%',
    },
    stepWrapper: {
        alignItems: 'center',
        width: 70,
    },
    stepDot: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#E2E8F0',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 8,
        zIndex: 2,
    },
    stepDotActive: {
        borderColor: '#c6040a',
        backgroundColor: '#fff',
    },
    stepDotCompleted: {
        backgroundColor: '#c6040a',
        borderColor: '#c6040a',
    },
    stepDotFuture: {
        borderColor: '#E2E8F0',
        backgroundColor: '#fff',
    },
    stepDotInner: {
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: '#c6040a',
    },
    stepLabel: {
        fontSize: 10,
        color: '#94A3B8',
        textAlign: 'center',
        lineHeight: 14,
    },
    stepLabelActive: {
        color: '#c6040a',
        fontWeight: '700',
    },
    stepLabelCompleted: {
        color: '#0F172A',
        fontWeight: '600',
    },
    stepDotSuccess: {
        backgroundColor: '#16A34A',
        borderColor: '#16A34A',
    },
    stepDotError: {
        backgroundColor: '#DC2626',
        borderColor: '#DC2626',
    },
    stepLabelError: {
        fontSize: 10,
        color: '#DC2626',
        textAlign: 'center',
        lineHeight: 14,
        fontWeight: '600',
    },
    statusResultContainer: {
        alignItems: 'center',
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    finalStatusText: {
        fontSize: 18,
        fontWeight: '700',
        marginBottom: 4,
    },
    finalStatusDesc: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
    },

    // Schedule Styles
    scheduleContainer: {
        marginTop: 24,
        paddingTop: 16,
        borderTopWidth: 1,
        borderTopColor: '#F1F5F9',
    },
    scheduleTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0F172A',
        marginBottom: 12,
    },
    scheduleHeader: {
        flexDirection: 'row',
        backgroundColor: '#F8FAFC',
        paddingVertical: 8,
        paddingHorizontal: 8,
        borderRadius: 8,
        marginBottom: 8,
    },
    headerText: {
        fontWeight: '600',
        color: '#64748B',
        fontSize: 12,
    },
    scheduleRow: {
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 8,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    colMonth: {
        width: '15%',
        fontSize: 13,
        color: '#334155',
    },
    colAmount: {
        width: '25%',
        fontSize: 13,
        fontWeight: '600',
        color: '#0F172A',
    },
    colDate: {
        width: '30%',
        fontSize: 13,
        color: '#64748B',
        textAlign: 'right',
    },
    colStatus: {
        width: '30%',
        fontSize: 12,
        fontWeight: '600',
        textAlign: 'right',
    },
});
