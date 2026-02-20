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
import { changeUsername } from '../../services/userService';
import { useAppAlert } from '../../components/App_Components/AppAlertProvider';

const ChangeUsername: React.FC = () => {
    const [currentUsername, setCurrentUsername] = useState('');
    const [newUsername, setNewUsername] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const { showAlert } = useAppAlert();

    useEffect(() => {
        loadUserData();
    }, []);

    const loadUserData = async () => {
        const userData = await getUserData();
        if (userData?.username) {
            setCurrentUsername(userData.username);
        }
    };

    const validateUsername = (username: string): string | null => {
        if (!username) {
            return 'Username is required';
        }
        if (username.length < 3) {
            return 'Username must be at least 3 characters';
        }
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            return 'Username can only contain letters, numbers, and underscores';
        }
        if (username === currentUsername) {
            return 'New username must be different from current username';
        }
        return null;
    };

    const handleSubmit = async () => {
        setError('');

        const validationError = validateUsername(newUsername);
        if (validationError) {
            setError(validationError);
            return;
        }

        setIsLoading(true);
        try {
            // New API doesn't require current username - uses JWT from headers
            // Returns new token since username changed
            const response = await changeUsername(newUsername);

            showAlert({
                type: 'success',
                title: 'Success',
                message: 'Your username has been updated successfully. You can now log in with your new username.',
                primaryLabel: 'OK',
                onPrimaryPress: () => router.back(),
            });
        } catch (error: any) {
            let errorMessage = 'Failed to change username. Please try again.';

            if (error.message?.includes('taken') || error.message?.includes('exists')) {
                errorMessage = 'This username is already taken. Please choose another one.';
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
            <Header title="Change Username" />

            <ScrollView
                style={styles.scrollView}
                contentContainerStyle={styles.scrollContent}
                keyboardShouldPersistTaps="handled"
            >
                <View style={styles.content}>
                    <View style={styles.infoCard}>
                        <Ionicons name="information-circle" size={20} color="#2196F3" />
                        <Text style={styles.infoText}>
                            Username can only contain letters, numbers, and underscores. Minimum 3 characters.
                        </Text>
                    </View>

                    {/* Current Username */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>Current Username</Text>
                        <View style={styles.readOnlyContainer}>
                            <Ionicons name="person-outline" size={20} color="#666" />
                            <Text style={styles.readOnlyText}>{currentUsername || 'Loading...'}</Text>
                        </View>
                    </View>

                    {/* New Username */}
                    <View style={styles.inputGroup}>
                        <Text style={styles.label}>New Username</Text>
                        <View style={styles.inputContainer}>
                            <Ionicons name="person" size={20} color="#666" style={styles.inputIcon} />
                            <TextInput
                                style={[styles.input, (error || newUsername.includes(" ")) && styles.inputError]}
                                value={newUsername}
                                onChangeText={(text) => {
                                    setNewUsername(text);
                                    setError('');
                                }}
                                placeholder="Enter new username"
                                placeholderTextColor="#999"
                                autoCapitalize="none"
                                autoCorrect={false}
                                editable={!isLoading}
                            />
                        </View>
                        {newUsername.includes(" ") && (
                            <Text style={styles.errorText}>Username cannot contain spaces</Text>
                        )}
                        {error && !newUsername.includes(" ") && (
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
                            <Text style={styles.submitButtonText}>Update Username</Text>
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

export default ChangeUsername;
