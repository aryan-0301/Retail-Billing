import { router } from 'expo-router';
import { getNewWalletBalance, getWalletHistory, INVOICE_GENERATION_COST } from '../services/walletService';
import { getKycStatus } from '../services/kycService';
import { getKycState } from './kycState';

/** Cache workflow "passed" when alreadyOnDashboard so returning to Homepage doesn't block on balance. */
const WORKFLOW_CACHE_MS = 60_000; // 60 seconds
let workflowCache: { passed: true; at: number } | null = null;

/**
 * Checks the user's progress (Wallet funded, then optional KYC prompt) and routes accordingly.
 * - wallet_funded = false → Top-up mandatory
 * - wallet_funded = true, KYC != COMPLETED → KYC prompt (Complete KYC / Skip for now)
 * - wallet_funded = true, KYC = COMPLETED → Dashboard
 * @param alreadyOnDashboard - If true, prevents redundant redirects to avoid loops.
 */
export const navigateToCorrectWorkflow = async (alreadyOnDashboard: boolean = false) => {
    try {
        // When returning to Homepage: use cached result so screen shows immediately
        if (alreadyOnDashboard && workflowCache && Date.now() - workflowCache.at < WORKFLOW_CACHE_MS) {
            return true;
        }

        console.log('[NavigationGuard] Checking user status...');

        // CRITICAL FIX: If we just logged in, AsyncStorage might need a millisecond to "settle"
        if (!alreadyOnDashboard) {
            await new Promise(resolve => setTimeout(resolve, 300));
        }

        // 1. Check Wallet Balance & History
        const balance = await getNewWalletBalance();
        const history = await getWalletHistory();

        console.log('[NavigationGuard] Current Balance:', balance);
        console.log('[NavigationGuard] History count:', history.length);

        const isNewUser = history.length === 0;

        if (isNewUser) {
            // New User must have at least 499
            if (balance < 499) {
                workflowCache = null;
                console.log('[NavigationGuard] New user balance insufficient (< 499). Redirecting to Top-up.');
                router.replace('/Authentication/onboarding-topup');
                return false;
            }
        } else {
            // Existing User must have at least INVOICE_GENERATION_COST (10)
            if (balance < INVOICE_GENERATION_COST) {
                workflowCache = null;
                console.log(`[NavigationGuard] Existing user balance insufficient (< ${INVOICE_GENERATION_COST}). Redirecting to Top-up.`);
                router.replace('/Authentication/onboarding-topup');
                return false;
            }
        }

        // 2. Wallet funded: check KYC state for post-login redirect only
        if (!alreadyOnDashboard) {
            const kycStatus = await getKycStatus();
            const kycState = getKycState(kycStatus);
            if (kycState === 'COMPLETED') {
                if (kycStatus.udaanRegistrationStatus === 'FAILED') {
                    console.log('[NavigationGuard] KYC complete but Udaan failed. Redirecting to Completion.');
                    workflowCache = null;
                    router.replace('/KYC/completion');
                    return false;
                }
                console.log('[NavigationGuard] Wallet funded, KYC complete. Redirecting to Dashboard.');
                workflowCache = { passed: true, at: Date.now() };
                router.replace('/User-pages/HomePage');
            } else {
                console.log('[NavigationGuard] Wallet funded, KYC incomplete. Redirecting to KYC Overview.');
                workflowCache = null;
                router.replace('/KYC/overview');
            }
            return true;
        }

        workflowCache = { passed: true, at: Date.now() };
        console.log('[NavigationGuard] Already on Dashboard.');
        return true;

    } catch (error: any) {
        console.error('[NavigationGuard] Error checking status (might be 401):', error.message);

        if (error?.response?.status === 401 || error?.status === 401) {
            workflowCache = null;
            return false;
        }

        if (!alreadyOnDashboard) {
            router.replace('/User-pages/HomePage');
        }

        return false;
    }
};
