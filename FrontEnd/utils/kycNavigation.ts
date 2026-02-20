import { router } from 'expo-router';
import { getKycStatus } from '@/services/kycService';

/**
 * Central handler for post-KYC success: re-fetches KYC status and navigates to Home
 * with a reset stack so the user lands on Dashboard and back does not return to KYC steps.
 * Use after Aadhaar verification or Bank verification success.
 */
export async function postKycSuccessRedirect(): Promise<void> {
  await getKycStatus(); // Re-fetch so backend state is current; Home will refetch on focus anyway
  router.dismissAll();
  router.replace('/User-pages/HomePage');
}

/**
 * Navigate to Dashboard with stack reset (e.g. after "Skip for now" on KYC prompt).
 * Prevents back navigation to KYC prompt.
 */
export function goToDashboardAfterSkip(): void {
  router.dismissAll();
  router.replace('/User-pages/HomePage');
}
