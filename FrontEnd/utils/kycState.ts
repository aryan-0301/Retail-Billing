import type { KycStatusResponse } from '../services/kycService';

export type KycState = 'NOT_STARTED' | 'AADHAAR_DONE' | 'VERIFIED_PENDING_UDAAN' | 'UDAAN_FAILED' | 'COMPLETED';

/**
 * Derives UI KYC state from backend status.
 * Logic:
 * 1. kycVerified: false -> overview.tsx (NOT_STARTED or AADHAAR_DONE based on sub-fields)
 * 2. kycVerified: true && udaanRegistered: false -> completion.tsx (VERIFIED_PENDING_UDAAN or UDAAN_FAILED)
 * 3. kycVerified: true && udaanRegistered: true -> HomePage (COMPLETED)
 */
export function getKycState(status: KycStatusResponse | null | undefined): KycState {
    if (!status) return 'NOT_STARTED';

    const kycVerified = Boolean(status.fullyVerified || status.verificationStatus === 'VERIFIED' || status.verificationStatus === 'APPROVED');
    const udaanOk = Boolean(status.udaanRegistrationStatus === 'COMPLETED' || status.fullyVerified);

    if (kycVerified && udaanOk) return 'COMPLETED';

    if (kycVerified) {
        if (status.udaanRegistrationStatus === 'FAILED') return 'UDAAN_FAILED';
        return 'VERIFIED_PENDING_UDAAN';
    }

    // Not fully verified yet
    if (status.kycSubmitted === false) return 'NOT_STARTED';
    const aadhaar = Boolean(status.aadhaarVerified);
    const bank = Boolean(status.bankVerified);

    if (aadhaar && !bank) return 'AADHAAR_DONE';

    return 'NOT_STARTED';
}
