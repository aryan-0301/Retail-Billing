import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Modal, SafeAreaView, ActivityIndicator } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { getUserData } from '../../utils/auth';
import { getLoanRequests, type CreditRequestDTO } from '../../services/walletService';

// Display shape for list and modal (from API CreditRequestDTO)
type LoanItem = {
    id: number;
    date: string;
    amount: number;
    status: string;
    batchId: string;
    approvedAt?: string | null;
    approvedAmount?: number | null;
    tenureMonths?: number;
};

function mapApiLoanToItem(loan: CreditRequestDTO): LoanItem {
    return {
        id: loan.id,
        date: loan.createdAt || new Date().toISOString(),
        amount: loan.requestedAmount ?? loan.amount, // Requested Amount
        status: loan.status || 'PENDING',
        batchId: loan.requestNumber ?? `REQ-${loan.id}`,
        approvedAt: loan.approvedAt,
        approvedAmount: loan.approvedAmount,
        tenureMonths: loan.tenureMonths,
    };
}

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
    const s = (status || '').toUpperCase();

    if (s === 'ACCEPTED' || s === 'APPROVED') {
        currentStepIndex = 3;
        isApproved = true;
    } else if (s === 'REJECTED') {
        currentStepIndex = 3;
        isRejected = true;
    } else {
        // Pending / ON_HOLD / PENDING
        currentStepIndex = 2; // Active at "Admin Decision"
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
                    backgroundColor: isApproved ? '#16A34A' : (isRejected ? '#CBD5E1' : '#c6040a'),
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
                            if (isApproved) { dotColor = '#16A34A'; borderColor = '#16A34A'; }
                            else if (isRejected) { dotColor = '#DC2626'; borderColor = '#DC2626'; }
                        } else if (isCompleted || (isActive && (isApproved || isRejected))) {
                            dotColor = isApproved ? '#16A34A' : '#c6040a';
                            borderColor = dotColor;
                        } else if (isActive) {
                            dotColor = '#fff';
                            borderColor = '#c6040a';
                        }
                        return (
                            <View key={i} style={{
                                width: 8, height: 8, borderRadius: 4,
                                backgroundColor: dotColor, borderWidth: 1, borderColor: borderColor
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
                    backgroundColor: isApproved ? '#16A34A' : (isRejected ? '#CBD5E1' : '#c6040a')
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
                        if (isApproved) {
                            return (
                                <View key={i} style={styles.stepWrapper}>
                                    <View style={[styles.stepDot, styles.stepDotSuccess]}>
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    </View>
                                    <Text style={styles.stepLabelCompleted}>{step.title}</Text>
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
                        // Completed steps for approved/rejected/pending
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, isApproved ? styles.stepDotSuccess : styles.stepDotCompleted]}>
                                    {isApproved ? (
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
                        // Current Active Step (for Pending)
                        return (
                            <View key={i} style={styles.stepWrapper}>
                                <View style={[styles.stepDot, styles.stepDotActive]}>
                                    <View style={styles.stepDotInner} />
                                </View>
                                <Text style={styles.stepLabelActive}>{step.title}</Text>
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
                {isApproved && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#16A34A' }]}>Loan Approved</Text>
                        <Text style={styles.finalStatusDesc}>Funds have been added to your wallet.</Text>
                    </>
                )}
                {isRejected && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#DC2626' }]}>Loan Rejected</Text>
                        <Text style={styles.finalStatusDesc}>Based on internal policy criteria.</Text>
                    </>
                )}
                {!isApproved && !isRejected && (
                    <>
                        <Text style={[styles.finalStatusText, { color: '#D97706' }]}>Loan Pending Approval</Text>
                        <Text style={styles.finalStatusDesc}>Your application is under review.</Text>
                    </>
                )}
            </View>
        </View>
    );
};

export default function AppliedLoans() {
    const [loans, setLoans] = useState<LoanItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [selectedLoan, setSelectedLoan] = useState<LoanItem | null>(null);

    const loadLoans = useCallback(async () => {
        try {
            setLoadError(null);
            setLoading(true);
            const user = await getUserData();
            if (!user?.id) {
                setLoans([]);
                return;
            }
            const list = await getLoanRequests(user.id);
            setLoans(list.map(mapApiLoanToItem));
        } catch (e) {
            console.error('AppliedLoans loadLoans:', e);
            setLoadError('Failed to load loan history. Please try again.');
            setLoans([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            loadLoans();
        }, [loadLoans])
    );

    const getStatusColor = (status: string) => {
        const s = (status || '').toUpperCase();
        if (s === 'ACCEPTED' || s === 'APPROVED') return '#16A34A';
        if (s === 'REJECTED') return '#DC2626';
        if (s === 'ON_HOLD' || s === 'ONHOLD') return '#D97706';
        return '#64748B';
    };

    const getStatusLabel = (status: string) => {
        const s = (status || '').toUpperCase();
        if (s === 'ACCEPTED' || s === 'APPROVED') return 'Accepted';
        if (s === 'REJECTED') return 'Rejected';
        if (s === 'ON_HOLD' || s === 'ONHOLD') return 'Pending';
        if (s === 'PENDING') return 'Pending';
        return status;
    };

    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString('en-IN', {
            day: '2-digit', month: 'short', year: 'numeric'
        });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#0F172A" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Applied Loans</Text>
                <View style={{ width: 40 }} />
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {loading ? (
                    <View style={styles.centerMessage}>
                        <ActivityIndicator size="large" color="#c6040a" />
                        <Text style={styles.messageText}>Loading loan history...</Text>
                    </View>
                ) : loadError ? (
                    <View style={styles.centerMessage}>
                        <Ionicons name="alert-circle-outline" size={48} color="#64748B" />
                        <Text style={styles.messageText}>{loadError}</Text>
                    </View>
                ) : loans.length === 0 ? (
                    <View style={styles.centerMessage}>
                        <Ionicons name="document-text-outline" size={48} color="#94A3B8" />
                        <Text style={styles.messageText}>No loan history found</Text>
                    </View>
                ) : (
                    <View style={styles.listContainer}>
                        {loans.map((loan) => (
                            <TouchableOpacity
                                key={loan.id}
                                style={styles.card}
                                onPress={() => setSelectedLoan(loan)}
                                activeOpacity={0.7}
                            >
                                <View style={styles.cardRow}>
                                    <View>
                                        <Text style={styles.amount}>₹{loan.amount.toLocaleString('en-IN')}</Text>
                                        <Text style={styles.date}>Requested: {formatDate(loan.date)}</Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(loan.status) + '20' }]}>
                                            <Text style={[styles.statusText, { color: getStatusColor(loan.status) }]}>
                                                {getStatusLabel(loan.status)}
                                            </Text>
                                        </View>
                                        <View style={{ marginTop: 8 }}>
                                            <StatusTracker status={loan.status} compact={true} />
                                        </View>
                                        <Text style={styles.batchId}>{loan.batchId}</Text>
                                    </View>
                                </View>
                            </TouchableOpacity>
                        ))}
                    </View>
                )}
            </ScrollView>

            {/* Footer Note */}
            <View style={styles.footerNoteContainer}>
                <Text style={styles.footerNoteText}>
                    Loan approval is subject to verification and internal policies. Approval timelines may vary.
                </Text>
                <Text style={[styles.footerNoteText, { marginTop: 8 }]}>
                    लोन की स्वीकृति सत्यापन और आंतरिक नीतियों के अधीन है। स्वीकृति में लगने वाला समय बदल सकता है।
                </Text>
            </View>

            {/* Loan Details Modal */}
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
                            <View>
                                <View style={styles.detailRow}>
                                    <View>
                                        <Text style={styles.detailLabel}>Loan Amount</Text>
                                        <Text style={styles.detailValue}>₹{selectedLoan.amount.toLocaleString('en-IN')}</Text>
                                    </View>
                                    <View style={{ alignItems: 'flex-end' }}>
                                        <Text style={styles.detailLabel}>Request Date</Text>
                                        <Text style={styles.detailValue}>{formatDate(selectedLoan.date)}</Text>
                                    </View>
                                </View>

                                <View style={[styles.detailRow, { marginTop: 24 }]}>
                                    <View>
                                        <Text style={styles.detailLabel}>Batch ID</Text>
                                        <Text style={styles.detailValue}>{selectedLoan.batchId}</Text>
                                    </View>
                                </View>

                                <View style={styles.divider} />

                                <Text style={styles.trackerTitle}>Application Status</Text>
                                <StatusTracker status={selectedLoan.status} />

                                {/* Repayment Schedule for Approved Loans */}
                                {(selectedLoan.status === 'APPROVED' || selectedLoan.status === 'ACCEPTED') && (
                                    <View style={styles.scheduleContainer}>
                                        <Text style={styles.scheduleTitle}>Repayment Schedule</Text>

                                        <View style={styles.scheduleHeader}>
                                            <Text style={[styles.colMonth, styles.headerText]}>Month</Text>
                                            <Text style={[styles.colAmount, styles.headerText]}>Amount</Text>
                                            <Text style={[styles.colDate, styles.headerText]}>Due Date</Text>
                                        </View>

                                        {(() => {
                                            // Schedule Generation Logic
                                            const principal = selectedLoan.approvedAmount || selectedLoan.amount;
                                            const duration = selectedLoan.tenureMonths || 12; // Use returned tenure
                                            const startDate = selectedLoan.approvedAt ? new Date(selectedLoan.approvedAt) : new Date();

                                            // Calculate EMI (Principal / Duration)
                                            // Ensure duration > 0 to avoid division by zero
                                            const effectiveDuration = duration > 0 ? duration : 12;
                                            const emiAmount = Math.ceil(principal / effectiveDuration);

                                            return Array.from({ length: effectiveDuration }).map((_, i) => {
                                                const monthNum = i + 1;

                                                // Due Date: Start Date + (i+1) Months
                                                const dueDate = new Date(startDate);
                                                dueDate.setMonth(startDate.getMonth() + monthNum);

                                                return (
                                                    <View key={i} style={styles.scheduleRow}>
                                                        <Text style={styles.colMonth}>{monthNum}</Text>
                                                        <Text style={styles.colAmount}>₹{emiAmount.toLocaleString('en-IN')}</Text>
                                                        <Text style={styles.colDate}>{dueDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</Text>
                                                    </View>
                                                );
                                            });
                                        })()}
                                    </View>
                                )}

                            </View>
                        )}
                    </View>
                </View>
            </Modal>

        </SafeAreaView>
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
        padding: 16,
    },
    centerMessage: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 48,
        gap: 12,
    },
    messageText: {
        fontSize: 14,
        color: '#64748B',
        textAlign: 'center',
    },
    listContainer: {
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
    },
    cardRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    amount: {
        fontSize: 18,
        fontWeight: '700',
        color: '#0F172A',
    },
    date: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 4,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
    },
    statusText: {
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    batchId: {
        fontSize: 10,
        color: '#94A3B8',
        marginTop: 6,
    },

    // Footer
    footerNoteContainer: {
        padding: 24,
        paddingBottom: 40,
        backgroundColor: '#F1F5F9', // Slightly distinct footer background
        marginTop: 'auto',
    },
    footerNoteText: {
        fontSize: 12,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 18,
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
        minHeight: 450,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 24,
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
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    detailLabel: {
        fontSize: 13,
        color: '#64748B',
        marginBottom: 4,
    },
    detailValue: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0F172A',
    },
    divider: {
        height: 1,
        backgroundColor: '#E2E8F0',
        marginVertical: 24,
    },

    // Result States
    trackerTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0F172A',
        marginBottom: 20,
    },
    resultContainer: {
        alignItems: 'center',
        paddingVertical: 20,
    },
    resultText: {
        fontSize: 18,
        fontWeight: '700',
        marginTop: 12,
    },
    resultDesc: {
        fontSize: 14,
        color: '#64748B',
        marginTop: 8,
        textAlign: 'center',
    },

    // Tracking UI
    trackerContainer: {
        paddingHorizontal: 0,
        marginTop: 10,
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
    // Repayment Schedule Styles
    scheduleContainer: {
        marginTop: 24,
        borderTopWidth: 1,
        borderTopColor: '#E2E8F0',
        paddingTop: 16,
    },
    scheduleTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#0F172A',
        marginBottom: 12,
    },
    scheduleHeader: {
        flexDirection: 'row',
        backgroundColor: '#F1F5F9',
        paddingVertical: 8,
        paddingHorizontal: 12,
        borderRadius: 8,
        marginBottom: 8,
    },
    scheduleRow: {
        flexDirection: 'row',
        paddingVertical: 10,
        paddingHorizontal: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    colMonth: {
        flex: 1,
        fontSize: 13,
        color: '#64748B',
    },
    colAmount: {
        flex: 1,
        fontSize: 13,
        color: '#0F172A',
        fontWeight: '600',
        textAlign: 'right',
    },
    colDate: {
        flex: 1.5,
        fontSize: 13,
        color: '#64748B',
        textAlign: 'right',
    },
    headerText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#475569',
    },
});
