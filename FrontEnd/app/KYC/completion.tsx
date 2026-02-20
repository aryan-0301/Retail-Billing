import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { submitFinalKyc } from '@/services/kycService';
import { postKycSuccessRedirect } from '@/utils/kycNavigation';

export default function KYCCompletion() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFinish = async () => {
        setSubmitting(true);
        setError(null);
        try {
            await submitFinalKyc();
            // Redirect to OTP verification page instead of home
            // @ts-ignore
            router.replace('/KYC/kyc-otp-verification');
        } catch (err: any) {
            console.error('Final KYC submit error:', err);
            setError(err.message || 'Submission failed. Please try again.');
            setSubmitting(false);
        }
    };

    return (
        <SafeAreaView style={styles.centerContainer}>
            <View style={styles.card}>
                <View style={styles.successCircle}>
                    <Ionicons name="checkmark-done" size={48} color="#fff" />
                </View>

                <Text style={styles.title}>KYC Verified</Text>
                <Text style={styles.subtitle}>
                    Your KYC details have been verified. Click below to submit and verify OTP.
                </Text>

                {error && (
                    <Text style={{ color: 'red', marginBottom: 10, textAlign: 'center' }}>{error}</Text>
                )}

                <View style={styles.summaryList}>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryText}>Aadhaar</Text>
                        <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    </View>
                    <View style={styles.summaryItem}>
                        <Text style={styles.summaryText}>Bank Account</Text>
                        <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    </View>
                </View>

                <TouchableOpacity
                    style={styles.buttonContainer}
                    onPress={handleFinish}
                    disabled={submitting}
                >
                    <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                        {submitting ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Submit</Text>
                        )}
                    </LinearGradient>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    centerContainer: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 24,
        padding: 32,
        width: '100%',
        alignItems: 'center',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.1,
        shadowRadius: 16,
        elevation: 4,
    },
    successCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#10B981',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    errorCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#EF4444',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
    },
    title: {
        fontSize: 24,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 8,
        textAlign: 'center',
    },
    subtitle: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        marginBottom: 40,
    },
    summaryList: {
        width: '100%',
        marginBottom: 32,
    },
    summaryItem: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#F1F5F9',
    },
    summaryText: {
        fontSize: 16,
        color: '#334155',
        fontWeight: '500',
    },
    buttonContainer: {
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
    },
    button: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});
