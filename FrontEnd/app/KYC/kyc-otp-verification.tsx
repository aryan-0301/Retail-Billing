import React, { useState, useRef, useEffect } from "react";
import {
    View,
    Text,
    StyleSheet,
    TouchableOpacity,
    TextInput,
    Animated,
    ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import Ionicons from "@expo/vector-icons/Ionicons";
import { useRouter } from "expo-router";
import KeyboardScreen from "@/components/KeyboardScreen";
import { verifyUdaanOtp, getKycStatus } from "@/services/kycService";
import { postKycSuccessRedirect } from "@/utils/kycNavigation";
import { useAppAlert } from "@/components/App_Components/AppAlertProvider";

export default function KycOtpVerification() {
    const router = useRouter();
    const { showAlert } = useAppAlert();

    const [otp, setOtp] = useState<string[]>(new Array(6).fill(""));
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string>("");

    const inputRefs = useRef<TextInput[]>([]);
    const shakeAnim = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        // Auto-focus first input
        setTimeout(() => inputRefs.current[0]?.focus(), 500);
    }, []);

    const handleOtpChange = (text: string, index: number) => {
        const numericText = text.replace(/[^0-9]/g, "");

        if (numericText.length > 1) {
            // Handle paste
            const pastedOtp = numericText.slice(0, 6);
            const newOtp = [...otp];
            pastedOtp.split("").forEach((char, i) => {
                if (index + i < 6) newOtp[index + i] = char;
            });
            setOtp(newOtp);
            const nextIndex = Math.min(index + pastedOtp.length, 5);
            inputRefs.current[nextIndex]?.focus();
        } else {
            const newOtp = [...otp];
            newOtp[index] = numericText;
            setOtp(newOtp);
            setError("");
            if (numericText && index < 5) {
                inputRefs.current[index + 1]?.focus();
            }
        }

        // Auto-verify if all filled
        const updatedOtp = numericText.length > 1
            ? numericText.slice(0, 6).split("")
            : [...otp.slice(0, index), numericText, ...otp.slice(index + 1)];

        if (updatedOtp.every((digit) => digit !== "") && updatedOtp.length === 6) {
            // Optional: auto-submit
        }
    };

    const handleKeyPress = (key: string, index: number) => {
        if (key === "Backspace" && !otp[index] && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    };

    const shakeAnimation = () => {
        shakeAnim.setValue(0);
        Animated.sequence([
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
            Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
        ]).start();
    };

    const handleVerify = async () => {
        const otpString = otp.join("");

        if (otpString.length !== 6) {
            setError("Please enter all 6 digits");
            shakeAnimation();
            return;
        }

        setIsLoading(true);
        setError("");

        try {
            await verifyUdaanOtp(otpString);

            // Success
            postKycSuccessRedirect();

        } catch (err: any) {
            console.error("OTP Error:", err);
            setError(err.message || "Invalid OTP. Please try again.");
            shakeAnimation();
            setOtp(new Array(6).fill(""));
            inputRefs.current[0]?.focus();
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
            <KeyboardScreen contentContainerStyle={styles.scrollContent} bounces={false}>

                <View style={styles.header}>
                    <TouchableOpacity onPress={() => router.replace('/KYC/completion')} style={styles.backButton}>
                        <Ionicons name="arrow-back" size={24} color="#333" />
                    </TouchableOpacity>
                </View>

                <View style={styles.iconContainer}>
                    <LinearGradient
                        colors={['#c6040a', '#ff6b6b']}
                        style={styles.iconCircle}
                    >
                        <Ionicons name="shield-checkmark" size={48} color="#fff" />
                    </LinearGradient>
                </View>

                <Text style={styles.title}>Verify OTP</Text>
                <Text style={styles.subtitle}>
                    Enter the 6-digit OTP sent to your registered mobile number
                </Text>

                <Animated.View style={[styles.formContainer, { transform: [{ translateX: shakeAnim }] }]}>
                    <View style={styles.otpContainer}>
                        {otp.map((digit, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.otpInputWrapper,
                                    digit ? styles.otpInputFilled : null,
                                    error ? styles.otpInputError : null,
                                ]}
                            >
                                <TextInput
                                    ref={(ref) => { if (ref) inputRefs.current[index] = ref; }}
                                    style={styles.otpInput}
                                    value={digit}
                                    onChangeText={(text) => handleOtpChange(text, index)}
                                    onKeyPress={({ nativeEvent }) => handleKeyPress(nativeEvent.key, index)}
                                    keyboardType="number-pad"
                                    maxLength={1}
                                    selectTextOnFocus
                                    editable={!isLoading}
                                />
                            </View>
                        ))}
                    </View>

                    {error ? (
                        <View style={styles.errorContainer}>
                            <Text style={styles.errorText}>{error}</Text>
                        </View>
                    ) : null}

                    <TouchableOpacity
                        style={styles.buttonContainer}
                        onPress={handleVerify}
                        disabled={isLoading || otp.some((digit) => !digit)}
                    >
                        <LinearGradient colors={['#c6040a', '#f04f54']} style={styles.button}>
                            {isLoading ? (
                                <ActivityIndicator color="#fff" />
                            ) : (
                                <Text style={styles.buttonText}>Verify OTP</Text>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>

                </Animated.View>

            </KeyboardScreen>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: "#fff",
    },
    scrollContent: {
        padding: 24,
        flexGrow: 1,
        alignItems: 'center',
    },
    header: {
        width: '100%',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    backButton: {
        padding: 8,
        marginLeft: -8,
    },
    iconContainer: {
        marginBottom: 24,
        alignItems: 'center',
    },
    iconCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 16,
        shadowColor: "#c6040a",
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    title: {
        fontSize: 28,
        fontWeight: "bold",
        color: "#333",
        marginBottom: 8,
        textAlign: "center",
    },
    subtitle: {
        fontSize: 16,
        color: "#666",
        textAlign: "center",
        maxWidth: '80%',
        marginBottom: 32,
    },
    formContainer: {
        width: '100%',
        marginTop: 8,
    },
    otpContainer: {
        flexDirection: "row",
        justifyContent: "space-between",
        marginBottom: 24,
        gap: 8,
    },
    otpInputWrapper: {
        flex: 1,
        aspectRatio: 0.85,
        maxWidth: 50,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: "#e0e0e0",
        backgroundColor: "#f8f8f8",
        justifyContent: "center",
        alignItems: "center",
    },
    otpInputFilled: {
        borderColor: "#c6040a",
        backgroundColor: "#fff",
    },
    otpInputError: {
        borderColor: "#c6040a",
        backgroundColor: "#fff5f5",
    },
    otpInput: {
        fontSize: 24,
        fontWeight: "bold",
        color: "#000",
        textAlign: "center",
        width: "100%",
        height: "100%",
    },
    errorContainer: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        marginBottom: 20,
        paddingHorizontal: 12,
        paddingVertical: 8,
        backgroundColor: "#fff5f5",
        borderRadius: 8,
    },
    errorText: {
        color: "#c6040a",
        fontSize: 14,
        marginLeft: 6,
        fontWeight: "500",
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
