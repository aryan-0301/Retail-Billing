import React, { useState, useEffect } from 'react';
import {
    View,
    Text,
    StyleSheet,
    TextInput,
    TouchableOpacity,
    ScrollView,
    ActivityIndicator,
    Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Header } from '../../app/Party Details/components/Header';
import { getUserData } from '../../utils/auth';
import { changeEmail } from '../../services/userService';

const ChangeEmailScreen: React.FC = () => {
    const [currentEmail, setCurrentEmail] = useState('');
    const [newEmail, setNewEmail] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [username, setUsername] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        loadUserData();
    }, []);

    const loadUserData = async () => {
        const userData = await getUserData();
        if (userData) {
            setCurrentEmail(userData.email || 'Not set');
            setUsername(userData.username);
        }
    };

    const validateEmail = (email: string): string | null => {
        if (!email) {
            return 'Email is required';
        }

        const emailRegex = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$/;
        if (!emailRegex.test(email)) {
            return 'Please enter a valid email address';
        }

        if (email === currentEmail) {
            return 'New email must be different from current email';
        }

        return null;
    };

    const handleSubmit = async () => {
        setError('');

        const validationError = validateEmail(newEmail);
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsLoading(true);
        try {
            // New API doesn't require username - uses JWT from headers
            await changeEmail(newEmail);

            Alert.alert(
                'Success',
                'Your email has been updated successfully.',
                [
                    {
                        text: 'OK',
                        onPress: () => router.back(),
                    },
                ]
            );
        } catch (error: any) {
            let errorMessage = 'Failed to change email. Please try again.';

            if (error.message?.includes('taken') || error.message?.includes('exists')) {
                errorMessage = 'This email is already registered to another account.';
            } else if (error.message) {
                errorMessage = error.message;
            }

            setError(errorMessage);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
            <Header title="Change Email" />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.content}>
                    <View style={styles.infoCard}>
                        <Ionicons name="information-circle" size={20} color="#2196F3" />
                        <Text style={styles.infoText}>
                            Enter a valid email address. This will be used for account recovery and notifications.
                        </Text>
                    </View>

                    {/* Current Email */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Current Email</Text>
                        <View style={styles.readOnlyContainer}>
                            <Ionicons name="mail-outline" size={20} color="#666" />
                            <Text style={styles.readOnlyText}>{currentEmail || 'Loading...'}</Text>
                        </View>
                    </View>

                    {/* New Email */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>New Email</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="mail" size={20} color="#666" style={styles.inputIcon} />
                            <TextInput
                                style={[styles.input, error && styles.inputError]}
                                value={newEmail}
                                onChangeText={(text) => {
                                    setNewEmail(text);
                                    setError('');
                                }}
                                placeholder="Enter new email address"
                                placeholderTextColor="#999"
                                autoCapitalize="none"
                                autoCorrect={false}
                                keyboardType="email-address"
                                editable={!isLoading}
                            />
                        </View>
                        {error && (
                            <Text style={styles.errorText}>{error}</Text>
                        )}
                    </View>

                    <TouchableOpacity
                        style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
                        onPress={handleSubmit}
                        disabled={isLoading}
                        activeOpacity={0.7}
                    >
                        {isLoading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.submitButtonText}>Update Email</Text>
                        )}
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
    infoCard: {
        flexDirection: 'row',
        backgroundColor: '#E3F2FD',
        padding: 12,
        borderRadius: 8,
        marginBottom: 24,
        alignItems: 'flex-start',
    },
    infoText: {
        flex: 1,
        fontSize: 13,
        color: '#1976D2',
        marginLeft: 8,
        lineHeight: 18,
    },
    inputGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: '#333',
        marginBottom: 8,
    },
    readOnlyContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#F5F5F5',
        borderWidth: 1,
        borderColor: '#E0E0E0',
        borderRadius: 8,
        padding: 12,
    },
    readOnlyText: {
        fontSize: 15,
        color: '#666',
        marginLeft: 8,
        fontWeight: '500',
    },
    inputContainer: {
        position: 'relative',
        flexDirection: 'row',
        alignItems: 'center',
    },
    inputIcon: {
        position: 'absolute',
        left: 12,
        zIndex: 1,
    },
    input: {
        flex: 1,
        backgroundColor: '#fff',
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 12,
        paddingLeft: 44,
        fontSize: 15,
        color: '#333',
    },
    inputError: {
        borderColor: '#F44336',
    },
    errorText: {
        fontSize: 12,
        color: '#F44336',
        marginTop: 4,
    },
    submitButton: {
        backgroundColor: '#c6040a',
        borderRadius: 8,
        padding: 16,
        alignItems: 'center',
        marginTop: 8,
    },
    submitButtonDisabled: {
        opacity: 0.6,
    },
    submitButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
    },
});

export default ChangeEmailScreen;
