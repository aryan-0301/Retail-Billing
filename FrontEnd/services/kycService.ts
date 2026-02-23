import api from './api';

export type KycStatusResponse = {
    aadhaarVerified?: boolean;
    bankVerified?: boolean;
    fullyVerified?: boolean;
    kycSubmitted?: boolean;
    verificationStatus?: string;
    udaanRegistrationStatus?: string;
    message?: string;
};

export const getKycStatus = async (): Promise<KycStatusResponse> => {
    try {
        const response = await api.get('/api/wallet/kyc-status');
        const data = response.data;
        if (data?.kycSubmitted === false) {
            return { aadhaarVerified: false, bankVerified: false, kycSubmitted: false, ...data };
        }
        return data as KycStatusResponse;
    } catch (error: any) {
        return { aadhaarVerified: false, bankVerified: false, kycSubmitted: false, udaanRegistrationStatus: 'NOT_STARTED' };
    }
};

export const sendAadhaarOtp = async (aadhaarNumber: string) => {
    try {
        const response = await api.post('/api/kyc/aadhaar/otp', { aadhaarNumber });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Failed to send OTP' };
    }
};

export const verifyAadhaarOtp = async (requestId: string, otp: string) => {
    try {
        const response = await api.post('/api/kyc/aadhaar/verify', { requestId, otp });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'OTP verification failed' };
    }
};

export const verifyBank = async (bankAccountNumber: string, ifscCode: string) => {
    try {
        const response = await api.post('/api/kyc/bank/verify', { bankAccountNumber, ifscCode });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Bank verification failed' };
    }
};

export const submitFinalKyc = async () => {
    try {
        const response = await api.post('/api/kyc/submit');
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'Final submission failed' };
    }
};

export const verifyUdaanOtp = async (otp: string) => {
    try {
        const response = await api.post('/api/kyc/verify-udaan-otp', { otp });
        return response.data;
    } catch (error: any) {
        throw error.response?.data || { message: 'OTP verification failed' };
    }
};
