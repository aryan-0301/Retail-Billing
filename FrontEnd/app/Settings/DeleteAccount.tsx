import React, { useState } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../app/Party Details/components/Header';

const DeleteAccount: React.FC = () => {
    const [confirmText, setConfirmText] = useState('');
    const [isChecked, setIsChecked] = useState(false);

    const handleDelete = () => {
        if (confirmText !== 'DELETE') {
            Alert.alert('Error', 'Please type DELETE to confirm account deletion.');
            return;
        }

        if (!isChecked) {
            Alert.alert('Error', 'Please confirm that you understand this action cannot be undone.');
            return;
        }

        // Show coming soon message since backend endpoint is not yet available
        Alert.alert(
            'Coming Soon',
            'Account deletion feature is currently unavailable. This feature will be available in a future update.',
            [
                {
                    text: 'OK',
                    onPress: () => router.back(),
                },
            ]
        );
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <Header title="Delete Account" />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.content}>
                    {/* Warning Banner */}
                    <View style={styles.warningBanner}>
                        <Ionicons name="warning" size={32} color="#F44336" />
                        <Text style={styles.warningTitle}>Delete Your Account?</Text>
                        <Text style={styles.warningSubtitle}>This action cannot be undone</Text>
                    </View>

                    {/* Consequences List */}
                    <View style={styles.consequencesCard}>
                        <Text style={styles.consequencesTitle}>What will happen:</Text>

                        <View style={styles.consequenceItem}>
                            <Ionicons name="close-circle" size={20} color="#F44336" />
                            <Text style={styles.consequenceText}>
                                All your personal data will be permanently deleted
                            </Text>
                        </View>

                        <View style={styles.consequenceItem}>
                            <Ionicons name="close-circle" size={20} color="#F44336" />
                            <Text style={styles.consequenceText}>
                                All sales, purchases, and transactions will be lost
                            </Text>
                        </View>

                        <View style={styles.consequenceItem}>
                            <Ionicons name="close-circle" size={20} color="#F44336" />
                            <Text style={styles.consequenceText}>
                                All inventory items and party records will be deleted
                            </Text>
                        </View>

                        <View style={styles.consequenceItem}>
                            <Ionicons name="close-circle" size={20} color="#F44336" />
                            <Text style={styles.consequenceText}>
                                This action is permanent and cannot be reversed
                            </Text>
                        </View>
                    </View>

                    {/* Confirmation Section */}
                    <View style={styles.confirmationSection}>
                        <Text style={styles.confirmationLabel}>
                            Type <Text style={styles.deleteText}>DELETE</Text> to confirm:
                        </Text>
                        <TextInput
                            style={styles.confirmInput}
                            value={confirmText}
                            onChangeText={setConfirmText}
                            placeholder="Type DELETE here"
                            placeholderTextColor="#999"
                            autoCapitalize="characters"
                        />
                    </View>

                    {/* Checkbox Confirmation */}
                    <TouchableOpacity
                        style={styles.checkboxContainer}
                        onPress={() => setIsChecked(!isChecked)}
                        activeOpacity={0.7}
                    >
                        <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
                            {isChecked && <Ionicons name="checkmark" size={18} color="#fff" />}
                        </View>
                        <Text style={styles.checkboxLabel}>
                            I understand this action is permanent and all my data will be deleted
                        </Text>
                    </TouchableOpacity>

                    {/* Delete Button */}
                    <TouchableOpacity
                        style={[
                            styles.deleteButton,
                            (confirmText !== 'DELETE' || !isChecked) && styles.deleteButtonDisabled
                        ]}
                        onPress={handleDelete}
                        disabled={confirmText !== 'DELETE' || !isChecked}
                        activeOpacity={0.7}
                    >
                        <Ionicons name="trash" size={20} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.deleteButtonText}>Delete My Account</Text>
                    </TouchableOpacity>

                    {/* Cancel Button */}
                    <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={() => router.back()}
                        activeOpacity={0.7}
                    >
                        <Text style={styles.cancelButtonText}>Cancel</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </SafeAreaView>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    scrollView: {
        flex: 1,
    },
    scrollContent: {
        paddingBottom: 32,
    },
    content: {
        padding: 16,
    },
    warningBanner: {
        backgroundColor: '#FFEBEE',
        borderRadius: 12,
        padding: 24,
        alignItems: 'center',
        marginBottom: 20,
        borderWidth: 2,
        borderColor: '#F44336',
    },
    warningTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#F44336',
        marginTop: 12,
    },
    warningSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 4,
    },
    consequencesCard: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 24,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    consequencesTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
        marginBottom: 16,
    },
    consequenceItem: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 12,
    },
    consequenceText: {
        flex: 1,
        fontSize: 14,
        color: '#666',
        marginLeft: 12,
        lineHeight: 20,
    },
    confirmationSection: {
        marginBottom: 20,
    },
    confirmationLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    deleteText: {
        color: '#F44336',
        fontWeight: 'bold',
    },
    confirmInput: {
        backgroundColor: '#fff',
        borderWidth: 2,
        borderColor: '#F44336',
        borderRadius: 8,
        padding: 12,
        fontSize: 15,
        color: '#333',
        fontWeight: '600',
    },
    checkboxContainer: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        marginBottom: 24,
    },
    checkbox: {
        width: 24,
        height: 24,
        borderRadius: 6,
        borderWidth: 2,
        borderColor: '#F44336',
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 2,
    },
    checkboxChecked: {
        backgroundColor: '#F44336',
    },
    checkboxLabel: {
        flex: 1,
        fontSize: 13,
        color: '#666',
        marginLeft: 12,
        lineHeight: 18,
    },
    deleteButton: {
        flexDirection: 'row',
        backgroundColor: '#F44336',
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    deleteButtonDisabled: {
        opacity: 0.4,
    },
    deleteButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
    cancelButton: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: '#ddd',
    },
    cancelButtonText: {
        color: '#666',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default DeleteAccount;
