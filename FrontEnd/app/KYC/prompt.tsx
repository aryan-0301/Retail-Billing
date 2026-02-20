/*
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { goToDashboardAfterSkip } from '@/utils/kycNavigation';


//  KYC Prompt: shown when wallet is funded but KYC is not completed.
//  User can "Complete KYC" or "Skip for now" (go to Dashboard).

export default function KYCPrompt() {
    const handleCompleteKyc = () => {
        router.replace('/KYC/overview');
    };

    const handleSkip = () => {
        goToDashboardAfterSkip();
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.card}>
                <View style={styles.iconWrap}>
                    <Ionicons name="id-card" size={48} color="#c6040a" />
                </View>
                <Text style={styles.title}>Complete KYC</Text>
                <Text style={styles.description}>
                    Verify your identity and bank account to unlock Credit and Loan features. You can do this now or later from the Dashboard.
                </Text>

                <TouchableOpacity style={styles.primaryButtonWrap} onPress={handleCompleteKyc} activeOpacity={0.8}>
                    <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.primaryButton}>
                        <Text style={styles.primaryButtonText}>Complete KYC</Text>
                    </LinearGradient>
                </TouchableOpacity>

                <TouchableOpacity style={styles.skipButton} onPress={handleSkip} activeOpacity={0.7}>
                    <Text style={styles.skipButtonText}>Skip for now</Text>
                </TouchableOpacity>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F8FAFC',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 28,
        width: '100%',
        maxWidth: 360,
        alignItems: 'center',
        shadowColor: '#64748B',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.08,
        shadowRadius: 12,
        elevation: 4,
    },
    iconWrap: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: '#FFF5F5',
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: '700',
        color: '#0F172A',
        marginBottom: 12,
        textAlign: 'center',
    },
    description: {
        fontSize: 15,
        color: '#64748B',
        textAlign: 'center',
        lineHeight: 22,
        marginBottom: 28,
    },
    primaryButtonWrap: {
        width: '100%',
        borderRadius: 12,
        overflow: 'hidden',
        marginBottom: 16,
    },
    primaryButton: {
        paddingVertical: 16,
        alignItems: 'center',
        justifyContent: 'center',
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    skipButton: {
        paddingVertical: 12,
        paddingHorizontal: 20,
    },
    skipButtonText: {
        color: '#64748B',
        fontSize: 15,
        fontWeight: '500',
    },
});
*/
export default function KYCPrompt() { return null; }
