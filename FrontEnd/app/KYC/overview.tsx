import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { getKycStatus } from '@/services/kycService';
import { clearToken, clearUserData } from '@/utils/auth';

export default function KYCOverview() {
    const [aadhaarVerified, setAadhaarVerified] = useState(false);
    const [bankVerified, setBankVerified] = useState(false);
    const [loading, setLoading] = useState(true);

    useFocusEffect(
        React.useCallback(() => {
            let cancelled = false;
            setLoading(true);
            getKycStatus()
                .then((status) => {
                    if (!cancelled) {
                        setAadhaarVerified(Boolean(status.aadhaarVerified));
                        setBankVerified(Boolean(status.bankVerified));
                    }
                })
                .catch(() => {
                    if (!cancelled) {
                        setAadhaarVerified(false);
                        setBankVerified(false);
                    }
                })
                .finally(() => {
                    if (!cancelled) setLoading(false);
                });
            return () => { cancelled = true; };
        }, [])
    );

    const handleBack = async () => {
        await clearToken();
        await clearUserData();
        router.replace('/Authentication/LogIn');
    };

    const handleStartAadhaar = () => {
        if (!aadhaarVerified) router.push('/KYC/aadhaar-input');
    };

    const handleStartBank = () => {
        if (aadhaarVerified && !bankVerified) router.push('/KYC/bank-verification');
    };

    return (
        <SafeAreaView style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Complete KYC Verification</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.content}>
                <Text style={styles.description}>
                    Verify your identity to ensure account security. This process takes just a few minutes.
                </Text>

                {loading ? (
                    <View style={styles.loadingWrap}>
                        <ActivityIndicator size="small" color="#c6040a" />
                        <Text style={styles.loadingText}>Loading KYC status…</Text>
                    </View>
                ) : (
                    <>
                        {/* Step 1: Aadhaar */}
                        <TouchableOpacity
                            style={styles.stepCard}
                            onPress={handleStartAadhaar}
                            disabled={aadhaarVerified}
                            activeOpacity={aadhaarVerified ? 1 : 0.7}
                        >
                            <View style={[styles.stepIcon, aadhaarVerified ? styles.stepIconSuccess : styles.stepIconActive]}>
                                <Ionicons name={aadhaarVerified ? "checkmark" : "person"} size={20} color="#fff" />
                            </View>
                            <View style={styles.stepTextContainer}>
                                <Text style={styles.stepTitle}>Aadhaar Verification</Text>
                                <Text style={styles.stepStatus}>
                                    {aadhaarVerified ? 'Completed' : 'Tap to start'}
                                </Text>
                            </View>
                            {aadhaarVerified ? (
                                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                            ) : (
                                <Ionicons name="chevron-forward" size={24} color="#c6040a" />
                            )}
                        </TouchableOpacity>

                        <View style={styles.connector} />

                        {/* Step 2: Bank */}
                        <TouchableOpacity
                            style={[styles.stepCard, !aadhaarVerified && styles.stepCardInactive]}
                            onPress={handleStartBank}
                            disabled={!aadhaarVerified}
                            activeOpacity={(!aadhaarVerified || bankVerified) ? 1 : 0.7}
                        >
                            <View style={[styles.stepIcon, bankVerified ? styles.stepIconSuccess : aadhaarVerified ? styles.stepIconActive : styles.stepIconInactive]}>
                                <Ionicons name="card" size={20} color="#fff" />
                            </View>
                            <View style={styles.stepTextContainer}>
                                <Text style={[styles.stepTitle, !aadhaarVerified && styles.textInactive]}>Bank Account</Text>
                                <Text style={styles.stepStatus}>
                                    {bankVerified ? 'Completed' : aadhaarVerified ? 'Unlocked' : 'Locked'}
                                </Text>
                            </View>
                            {bankVerified ? (
                                <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                            ) : !aadhaarVerified ? (
                                <Ionicons name="lock-closed" size={20} color="#9CA3AF" />
                            ) : (
                                <Ionicons name="chevron-forward" size={24} color="#c6040a" />
                            )}
                        </TouchableOpacity>

                        {aadhaarVerified && bankVerified && (
                            <Text style={styles.kycCompletedText}>KYC completed. You’re all set.</Text>
                        )}
                    </>
                )}
            </View>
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
        padding: 20,
    },
    description: {
        fontSize: 14,
        color: '#64748B',
        marginBottom: 24,
        lineHeight: 20,
    },
    stepCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        borderWidth: 1,
        borderColor: '#E2E8F0',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 4,
        elevation: 2,
    },
    stepCardInactive: {
        backgroundColor: '#F1F5F9',
        borderColor: '#E2E8F0',
        elevation: 0,
    },
    stepIcon: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    stepIconActive: {
        backgroundColor: '#c6040a',
    },
    stepIconSuccess: {
        backgroundColor: '#10B981',
    },
    stepIconInactive: {
        backgroundColor: '#CBD5E1',
    },
    stepTextContainer: {
        flex: 1,
    },
    stepTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#c6040a',
    },
    textInactive: {
        color: '#94A3B8',
    },
    stepStatus: {
        fontSize: 12,
        color: '#64748B',
        marginTop: 2,
    },
    connector: {
        width: 2,
        height: 24,
        backgroundColor: '#E2E8F0',
        marginLeft: 36,
    },
    loadingWrap: {
        paddingVertical: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loadingText: {
        marginTop: 8,
        fontSize: 14,
        color: '#64748B',
    },
    kycCompletedText: {
        marginTop: 16,
        fontSize: 14,
        fontWeight: '600',
        color: '#10B981',
        textAlign: 'center',
    },
});
