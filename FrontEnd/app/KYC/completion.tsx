import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { submitFinalKyc, getKycStatus } from '@/services/kycService';
import { postKycSuccessRedirect } from '@/utils/kycNavigation';

export default function KYCCompletion() {
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleFinish = async () => {
        setSubmitting(true);
        setError(null);
        try {
            await submitFinalKyc();
            // Success: Redirect to home/dashboard
            await postKycSuccessRedirect();
        } catch (err: any) {
            console.error('Final KYC submit error:', err);
            setError(err.message || 'Submission failed. Please try again.');
            setSubmitting(false);
        }
    };

    useEffect(() => {
        let isMounted = true;
        const checkStatus = async () => {
            try {
                const status = await getKycStatus();
                if (isMounted && status.udaanRegistrationStatus === 'FAILED') {
                    setError('Previous registration attempt failed. Please try submitting again.');
                }
            } catch (err) {
                console.error('Error fetching status in completion:', err);
            }
        };
        checkStatus();
        return () => { isMounted = false; };
    }, []);

    return (
        <SafeAreaView style={styles.centerContainer}>
            <View style={styles.card}>
                <View style={styles.successCircle}>
                    <Ionicons name="shield-checkmark" size={48} color="#fff" />
                </View>

                <Text style={styles.title}>All Set!</Text>
                <Text style={styles.subtitle}>
                    Your verification details are ready. Click below to complete your registration.
                </Text>

                {error && (
                    <View style={styles.errorBox}>
                        <Text style={styles.errorText}>{error}</Text>
                    </View>
                )}

                <TouchableOpacity
                    style={styles.buttonContainer}
                    onPress={handleFinish}
                    disabled={submitting}
                >
                    <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                        {submitting ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Submit & Continue</Text>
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
        backgroundColor: '#c6040a',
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
    errorBox: {
        backgroundColor: '#FEF2F2',
        padding: 12,
        borderRadius: 8,
        marginBottom: 20,
        width: '100%',
    },
    errorText: {
        color: '#EF4444',
        fontSize: 14,
        textAlign: 'center',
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
