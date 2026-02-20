import type { KycStatusResponse } from '../services/kycService';

export type KycState = 'NOT_STARTED' | 'AADHAAR_DONE' | 'COMPLETED';

/**
 * Derives UI KYC state from backend status.
 * Used by dashboard and KYC overview; do not duplicate this logic elsewhere.
 */
export function getKycState(status: KycStatusResponse | null | undefined): KycState {
    if (!status) return 'NOT_STARTED';
    if (status.kycSubmitted === false) return 'NOT_STARTED';
    const aadhaar = Boolean(status.aadhaarVerified);
    const bank = Boolean(status.bankVerified);
    if (!aadhaar && !bank) return 'NOT_STARTED';
    if (aadhaar && !bank) return 'AADHAAR_DONE';
    if (aadhaar && bank) return 'COMPLETED';
    return 'NOT_STARTED';
}
