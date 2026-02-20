/*
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';

//  Shown when user attempts to access Credit/Loan without completed KYC.
//  Single CTA: "Complete KYC" → KYC overview.

export default function KYCRequired() {
    const handleCompleteKyc = () => {
        router.replace('/KYC/overview');
    };

    const handleBack = () => {
        router.back();
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={handleBack} style={styles.backButton}>
                    <Ionicons name="arrow-back" size={24} color="#c6040a" />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>KYC Required</Text>
                <View style={{ width: 40 }} />
            </View>

            <View style={styles.card}>
                <View style={styles.iconWrap}>
                    <Ionicons name="lock-closed" size={48} color="#c6040a" />
                </View>
                <Text style={styles.title}>Complete KYC Required</Text>
                <Text style={styles.description}>
                    Credit and Loan features require completed KYC. Please verify your Aadhaar and Bank account to continue.
                </Text>

                <TouchableOpacity style={styles.primaryButtonWrap} onPress={handleCompleteKyc} activeOpacity={0.8}>
                    <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.primaryButton}>
                        <Text style={styles.primaryButtonText}>Complete KYC</Text>
                    </LinearGradient>
                </TouchableOpacity>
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
    card: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 24,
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
        maxWidth: 320,
        borderRadius: 12,
        overflow: 'hidden',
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
});
*/
export default function KYCRequired() { return null; }
