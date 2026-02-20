import React, { useState } from 'react';
import { View, StyleSheet, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import KeyboardScreen from '@/components/KeyboardScreen';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TextInput, Button, Appbar, Surface, HelperText, useTheme } from 'react-native-paper';
import { initiateWalletTopup, getWalletHistory, getWalletTransactions, INVOICE_GENERATION_COST } from '../../services/walletService';

export default function BusinessWalletTopupScreen() {
    const router = useRouter();
    const theme = useTheme();

    const [amount, setAmount] = useState('');
    const [purpose, setPurpose] = useState('');
    const [loading, setLoading] = useState(false);
    const [amountError, setAmountError] = useState('');
    const [purposeError, setPurposeError] = useState('');
    const [minAmount, setMinAmount] = useState(499);
    const [debugCounts, setDebugCounts] = useState({ history: 0, transactions: 0 });

    React.useEffect(() => {
        const checkHistory = async () => {
            try {
                // Check both History (Topups) and Transactions (Sales, etc.)
                const [history, transactions] = await Promise.all([
                    getWalletHistory().catch(e => { console.warn('History check failed', e); return []; }),
                    getWalletTransactions().catch(e => { console.warn('Txn check failed', e); return []; })
                ]);

                console.log('[BusinessWalletTopup] History:', history?.length, 'Transactions:', transactions?.length);
                setDebugCounts({ history: history?.length || 0, transactions: transactions?.length || 0 });

                if ((history && history.length > 0) || (transactions && transactions.length > 0)) {
                    console.log('[BusinessWalletTopup] Existing user detected. Setting min amount to 0.');
                    setMinAmount(0);
                } else {
                    console.log('[BusinessWalletTopup] No history found. Keeping default min amount 499.');
                }
            } catch (e) {
                console.error('Failed to check user history', e);
            }
        };
        checkHistory();
    }, []);

    const validate = () => {
        let isValid = true;

        // Validate Amount
        const numAmount = parseFloat(amount);
        if (!amount) {
            setAmountError('Amount is required');
            isValid = false;
        } else if (isNaN(numAmount) || numAmount < minAmount) {
            setAmountError(`Minimum deposit amount is ₹${minAmount}`);
            isValid = false;
        } else {
            setAmountError('');
        }

        // Validate Purpose
        if (!purpose.trim()) {
            setPurposeError('Purpose is required');
            isValid = false;
        } else {
            setPurposeError('');
        }

        return isValid;
    };

    const handleProceed = async () => {
        if (!validate()) return;

        try {
            setLoading(true);
            const res = await initiateWalletTopup(parseFloat(amount), purpose);

            // Navigate to PayU screen with params
            // We pass the response data as a stringified object or individual params
            // Using individual params to be safe with URL encoding
            router.push({
                pathname: '/BusinessWallet/payu',
                params: {
                    paymentData: JSON.stringify(res)
                }
            });
        } catch (error: any) {
            console.error('Topup Error Full Object:', JSON.stringify(error));
            if (error.response) {
                console.error('Topup Error Response Data:', JSON.stringify(error.response.data));
                console.error('Topup Error Status:', error.response.status);
            }

            const paramMsg = error.response?.data?.message || error.response?.data?.error;
            const displayMsg = typeof paramMsg === 'string' ? paramMsg : 'Failed to initiate top-up';

            Alert.alert('Top-Up Failed', displayMsg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <View style={styles.container}>
            <Appbar.Header elevated>
                <Appbar.BackAction onPress={() => router.back()} />
                <Appbar.Content title="Top Up Wallet" />
            </Appbar.Header>

            <KeyboardScreen contentContainerStyle={styles.content} style={styles.keyboardView}>
                <Surface style={styles.card} elevation={2}>
                    <Text variant="titleMedium" style={styles.headerText}>Enter Top-up Details</Text>

                    <View style={styles.inputContainer}>
                        <TextInput
                            mode="outlined"
                            label="Amount (₹)"
                            value={amount}
                            onChangeText={(text) => {
                                setAmount(text);
                                if (parseFloat(text) >= minAmount) setAmountError('');
                            }}
                            keyboardType="numeric"
                            error={!!amountError}
                            left={<TextInput.Affix text="₹" />}
                            style={styles.input}
                        />
                        <HelperText type="error" visible={!!amountError}>
                            {amountError}
                        </HelperText>
                    </View>

                    <View style={styles.inputContainer}>
                        <TextInput
                            mode="outlined"
                            label="Purpose"
                            placeholder="e.g. Commission, EMI, Recharge"
                            value={purpose}
                            onChangeText={(text) => {
                                setPurpose(text);
                                if (text.trim()) setPurposeError('');
                            }}
                            error={!!purposeError}
                            style={styles.input}
                        />
                        <HelperText type="error" visible={!!purposeError}>
                            {purposeError}
                        </HelperText>
                    </View>

                    <View style={styles.infoContainer}>
                        <Text variant="bodySmall" style={styles.infoText}>
                            • Minimum top-up amount is ₹{minAmount}
                        </Text>
                        <Text variant="bodySmall" style={styles.infoText}>
                            • Secure payment via PayU
                        </Text>
                        <Text variant="bodySmall" style={{ color: 'red', marginTop: 10 }}>
                            DEBUG INFO: Min: {minAmount} | Hist: {debugCounts.history} | Txn: {debugCounts.transactions}
                        </Text>
                    </View>
                </Surface>
            </KeyboardScreen>

            {/* Footer Button - Fixed at bottom */}
            <SafeAreaView style={styles.footerSafeArea} edges={["bottom"]}>
                <View style={styles.footer}>
                    <Button
                        mode="contained"
                        onPress={handleProceed}
                        loading={loading}
                        disabled={loading}
                        style={styles.button}
                        contentStyle={styles.buttonContent}
                    >
                        Proceed to Pay
                    </Button>
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    keyboardView: {
        flex: 1,
    },
    content: {
        padding: 16,
        paddingBottom: 100,
    },
    card: {
        padding: 20,
        borderRadius: 12,
        backgroundColor: 'white',
    },
    headerText: {
        marginBottom: 20,
        fontWeight: 'bold',
        textAlign: 'center',
    },
    inputContainer: {
        marginBottom: 8,
    },
    input: {
        backgroundColor: 'white',
        color: '#000',
    },
    infoContainer: {
        marginVertical: 16,
        padding: 10,
        backgroundColor: '#e3f2fd',
        borderRadius: 8,
    },
    infoText: {
        color: '#0277bd',
        marginBottom: 4,
    },
    footerSafeArea: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e0e0e0',
    },
    footer: {
        paddingTop: 16,
        paddingBottom: Platform.OS === 'ios' ? 8 : 12,
        paddingHorizontal: 16,
        backgroundColor: '#fff',
    },
    button: {
        borderRadius: 8,
    },
    buttonContent: {
        paddingVertical: 6,
    },
});
