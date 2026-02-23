import api, { walletApi } from './api';

// Business Wallet Types
export interface BusinessWalletDTO {
  id: number;
  userId: number;
  currentBalance: number;
  amount: number;
  loanPaidAmount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessWalletResponse {
  wallet?: BusinessWalletDTO;
  message?: string;
}

export interface AutoPayDTO {
  id: number;
  userId: number;
  topUpAmount: number;
  triggerAmount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface BusinessWalletHistoryDTO {
  id: number;
  userId: number;
  invoiceNumber: string | null;
  date: string;
  time: string;
  commissionAmount: number;
  totalAmountOfSale: number;
  transactionType: string;
  createdAt: string;
}

// Installment Type
export interface InstallmentDTO {
  installmentId: number;
  installmentNumber: number;
  emiAmount: number;
  dueDate: string;
  paidDate?: string | null;
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'PARTIALLY_PAID';
}

// New Wallet History Types
export interface WalletTransactionDTO {
  transactionId: number;
  userId: number;
  amount: number;
  type: string;
  subType: string;
  description: string;
  referenceId: string;
  transactionGroup: string;
  createdAt: string;
  updatedAt: string;
}

export interface WalletInstallmentDTO {
  installmentId: number;
  loanId: number;
  installmentNumber: number;
  dueDate: string;
  status: string;
  amount: number;
  paidDate: string | null;
}

export interface WalletEntryDTO {
  id: number;
  userId: number;
  amount: number;
  type: string;
  description: string;
  referenceId: string;
  invoiceId?: number;
  createdAt: string;
}

// Credit Request Types (mapped from backend LoanResponse)
export interface CreditRequestDTO {
  id: number;
  loanId?: number;
  requestNumber?: string;
  userId: number;
  amount: number;
  requestedAmount?: number;
  approvedAmount?: number | null;
  currentLoanAmount?: number;
  status: string;
  isAccepted?: boolean;
  remarks: string | null;
  message?: string | null;
  createdAt: string;
  updatedAt?: string;
  tenureMonths?: number;
  adminMessage?: string | null; // Admin notes for approved loans
  rejectionReason?: string | null; // Rejection reason for rejected loans
  approvedAt?: string | null; // Approval date
  installments?: InstallmentDTO[]; // Real repayment schedule
}

export interface CreditWalletDTO {
  id: number;
  userId: number;
  currentBalance: number;
  createdAt: string;
  updatedAt: string;
}

// Business Wallet API Functions
export async function getBusinessWallet(): Promise<BusinessWalletDTO | BusinessWalletResponse> {
  try {
    const res = await api.get<BusinessWalletDTO | BusinessWalletResponse>(`/api/v1/business-wallet`);
    return res.data;
  } catch (error: any) {
    console.error('[getBusinessWallet] Error:', error);
    throw error;
  }
}

export async function getNewWalletBalance(): Promise<number> {
  try {
    console.log('[getNewWalletBalance] Calling /wallet/balance');
    const res = await walletApi.get<any>(`/wallet/balance`);
    console.log('[getNewWalletBalance] Response:', res.status, res.data);

    // Safely extract balance
    let balance = 0;
    if (typeof res.data === 'number') {
      balance = res.data;
    } else if (res.data && typeof res.data === 'object') {
      // Check for common property names
      balance = res.data.balance || res.data.currentBalance || res.data.amount || 0;
    } else if (typeof res.data === 'string') {
      balance = parseFloat(res.data) || 0;
    }

    return balance;
  } catch (error: any) {
    console.error('[getNewWalletBalance] Error from 8082:', error);

    // Fallback: Try Main API (9090)
    try {
      console.log('[getNewWalletBalance] Retrying on Main API (9090) using /business-wallet');
      const fallbackRes = await api.get<any>(`/api/v1/business-wallet`);
      console.log('[getNewWalletBalance] Main API Response:', fallbackRes.status, fallbackRes.data);

      let balance = 0;
      const data = fallbackRes.data;

      // Check specific nested structure first (based on BusinessWalletResponse)
      if (data && data.wallet && (typeof data.wallet.currentBalance === 'number' || typeof data.wallet.currentBalance === 'string')) {
        balance = Number(data.wallet.currentBalance) || 0;
      }
      // Direct object property
      else if (data && (typeof data.currentBalance === 'number' || typeof data.currentBalance === 'string')) {
        balance = Number(data.currentBalance) || 0;
      }
      else if (typeof data === 'number') {
        balance = data;
      } else if (data && typeof data === 'object') {
        balance = Number(data.balance) || Number(data.currentBalance) || Number(data.amount) || 0;
      } else if (typeof data === 'string') {
        balance = parseFloat(data) || 0;
      }
      return balance;
    } catch (fallbackError) {
      console.error('[getNewWalletBalance] Fallback failed:', fallbackError);
      throw error; // Throw original error if both fail
    }
  }
}


export async function setLoanBalance(selectedAmount: number): Promise<BusinessWalletDTO> {
  try {
    const res = await api.put<BusinessWalletDTO>(`/api/v1/business-wallet/update-balance`, {
      selectedAmount,
    });
    return res.data;
  } catch (error: any) {
    console.error('[setLoanBalance] Error:', error);
    throw error;
  }
}

export async function payLoanAmount(loanAmount: number): Promise<BusinessWalletDTO | BusinessWalletResponse> {
  try {
    const res = await api.post<BusinessWalletDTO | BusinessWalletResponse>(
      `/api/v1/business-wallet/pay-loan`,
      { loanAmount }
    );
    return res.data;
  } catch (error: any) {
    console.error('[payLoanAmount] Error:', error);
    throw error;
  }
}

export async function getWalletHistory(): Promise<BusinessWalletHistoryDTO[]> {
  try {
    const res = await api.get<BusinessWalletHistoryDTO[]>(`/api/v1/business-wallet/history`);
    return res.data;
  } catch (error: any) {
    console.error('[getWalletHistory] Error:', error);
    throw error;
  }
}

export async function getWalletTransactions(): Promise<WalletTransactionDTO[]> {
  try {
    console.log('🔵 [getWalletTransactions] Calling:', walletApi.defaults.baseURL + '/wallet/transactions');
    const res = await walletApi.get<any>('/wallet/transactions');
    console.log('🟢 [getWalletTransactions] Status:', res.status, '| Count:', Array.isArray(res.data) ? res.data.length : 'not array');
    console.log('🟢 [getWalletTransactions] Response headers userId:', res.config?.headers?.Authorization ? 'token present' : 'NO TOKEN!');
    // Handle potential response wrappers
    if (Array.isArray(res.data)) {
      return res.data;
    } else if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    } else if (res.data && Array.isArray(res.data.content)) {
      return res.data.content;
    }
    console.warn('[getWalletTransactions] Unexpected response format:', res.data);
    return [];
  } catch (error: any) {
    console.error('[getWalletTransactions] Error:', error?.response?.status, error?.response?.data || error.message);
    throw error;
  }
}

export async function getWalletInstallments(): Promise<WalletInstallmentDTO[]> {
  try {
    const res = await walletApi.get<any>('/wallet/installments');
    // Handle potential response wrappers
    if (Array.isArray(res.data)) {
      return res.data;
    } else if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    } else if (res.data && Array.isArray(res.data.content)) {
      return res.data.content;
    }
    console.warn('[getWalletInstallments] Unexpected response format:', res.data);
    return [];
  } catch (error: any) {
    console.error('[getWalletInstallments] Error:', error);
    throw error;
  }
}

export async function getWalletEntries(): Promise<WalletEntryDTO[]> {
  try {
    console.log('🔵 [getWalletEntries] Calling:', walletApi.defaults.baseURL + '/wallet/entries');
    const res = await walletApi.get<any>('/wallet/entries');
    console.log('🟢 [getWalletEntries] Status:', res.status, '| Count:', Array.isArray(res.data) ? res.data.length : 'not array');
    // Handle potential response wrappers
    if (Array.isArray(res.data)) {
      return res.data;
    } else if (res.data && Array.isArray(res.data.data)) {
      return res.data.data;
    } else if (res.data && Array.isArray(res.data.content)) {
      return res.data.content;
    }
    console.warn('[getWalletEntries] Unexpected response format:', res.data);
    return [];
  } catch (error: any) {
    console.error('[getWalletEntries] Error:', error?.response?.status, error?.response?.data || error.message);
    throw error;
  }
}


// AutoPay API Functions
export async function createOrUpdateAutoPay(
  topUpAmount: number,
  triggerAmount: number
): Promise<AutoPayDTO> {
  try {
    const res = await api.post<AutoPayDTO>(`/api/v1/business-wallet/autopay`, {
      topUpAmount,
      triggerAmount,
    });
    return res.data;
  } catch (error: any) {
    console.error('[createOrUpdateAutoPay] Error:', error);
    throw error;
  }
}

export async function getAutoPay(): Promise<AutoPayDTO | null> {
  try {
    const res = await api.get<AutoPayDTO>(`/api/v1/business-wallet/autopay`);
    return res.data;
  } catch (error: any) {
    if (error.response?.status === 404) {
      return null;
    }
    console.error('[getAutoPay] Error:', error);
    throw error;
  }
}


export async function deleteAutoPay(): Promise<void> {
  try {
    await api.delete(`/api/v1/business-wallet/autopay`);
  } catch (error: any) {
    console.error('[deleteAutoPay] Error:', error);
    throw error;
  }
}

// Wallet Topup Functions
export interface PayUParams {
  key: string;
  txnid: string;
  amount: string;
  productinfo: string;
  firstname: string;
  email: string;
  udf1: string;
  surl: string;
  furl: string;
  hash: string;
  paymentUrl?: string;
  phone?: string;
  lastname?: string;
  address1?: string;
  city?: string;
  state?: string;
  country?: string;
  zipcode?: string;
}

/**
 * Maps backend PaymentInitResponse (txnId, productInfo) to PayU form fields (txnid, productinfo).
 */
function normalizePayUResponse(raw: unknown): PayUParams {
  const r = (raw as any)?.payuParams ?? (raw as any)?.data ?? (raw as any);
  if (!r) throw new Error('Invalid payment response');
  return {
    key: r.key ?? '',
    txnid: r.txnId ?? r.txnid ?? '',
    amount: String(r.amount ?? 0),
    productinfo: r.productInfo ?? r.productinfo ?? 'WALLET_TOPUP',
    firstname: r.firstname ?? 'User',
    email: r.email ?? 'user@example.com',
    udf1: r.udf1 ?? '',
    // Dynamically use the active Base URL (handles 192.168.x.x, 10.0.2.2, localhost automatically)
    surl: `${(walletApi.defaults.baseURL || 'http://localhost:8082').replace(/\/$/, '')}/payu/success`,
    furl: `${(walletApi.defaults.baseURL || 'http://localhost:8082').replace(/\/$/, '')}/payu/failure`,
    hash: r.hash ?? '',
    paymentUrl: r.paymentUrl,
    phone: r.phone ?? '9999999999',
  };
}

/**
 * Initiates wallet top-up. Uses POST /api/wallet/topup/custom?amount=...
 * Backend returns PaymentInitResponse; we normalize to PayUParams for the PayU form.
 */
export async function initiateWalletTopup(
  amount: number,
  purpose: string,
  userId?: number,
  email?: string,
  firstname?: string
): Promise<PayUParams> {
  try {
    // Try Wallet Service (8082) for initiation
    // Uses PaymentController.java endpoint: /payments/initiate(POST body)
    if (!userId) {
      // Fallback if userId not provided (should be provided by component)
      throw new Error("User ID is required for wallet top-up");
    }

    const res = await walletApi.post(`/payments/initiate`, {
      userId,
      amount,
      email: email || 'user@example.com',
      firstname: firstname || 'User',
      purpose // Not used by backend but safe to add if needed later? No, strict body check usually.
    });

    // The response is PaymentInitResponse directly, not wrapped in {data: ...}
    // But normalizePayUResponse handles that.
    return normalizePayUResponse(res.data);
  } catch (error: any) {
    console.error('[initiateWalletTopup] Error:', error);
    throw error;
  }
}

/**
 * Verifies PayU success callback by sending form data to the backend.
 */
export async function verifyPayUSuccess(data: Record<string, any>): Promise<any> {
  try {
    const params = new URLSearchParams();
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        params.append(key, String(data[key]));
      }
    });

    console.log('[verifyPayUSuccess] Verifying payment on Wallet Service (8082)...');

    const res = await walletApi.post('/payu/success', params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return res.data;
  } catch (error: any) {
    console.error('[verifyPayUSuccess] Error:', error);
    throw error;
  }
}

/**
 * Handle PayU failure callback
 */
export async function verifyPayUFailure(data: Record<string, any>): Promise<any> {
  try {
    const params = new URLSearchParams();
    Object.keys(data).forEach(key => {
      if (data[key] !== null && data[key] !== undefined) {
        params.append(key, String(data[key]));
      }
    });

    console.log('[verifyPayUFailure] Verifying failure on Wallet Service (8082)...');

    const res = await walletApi.post('/payu/failure', params.toString(), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return res.data;
  } catch (error: any) {
    console.error('[verifyPayUFailure] Error:', error);
    throw error;
  }
}

// Credit Request API Functions (uses walletApi - port 8082)
export async function createLoanRequest(
  requestedAmount: number,
  tenureMonths: number = 3,
  message?: string
): Promise<CreditRequestDTO> {
  try {
    console.log(`[createLoanRequest] POST /credit-loan/request. Amount: ${requestedAmount}`);
    // EndPoint: POST /credit-loan/request
    // Payload: LoanRequest { amount, tenureMonths, message }
    const res = await walletApi.post<any>(`/credit-loan/request`, {
      amount: requestedAmount,
      tenureMonths: tenureMonths,
      message: message,
    });

    const loan = res.data;
    // Map LoanResponse to CreditRequestDTO
    return {
      id: loan.loanId,
      userId: loan.userId,
      amount: loan.amount, // LoanResponse 'amount' is the requested/principal amount
      requestedAmount: loan.amount,
      approvedAmount: loan.approvedAmount,
      currentLoanAmount: loan.amount, // Placeholder/Context dependent
      status: loan.status,
      isAccepted: loan.status === 'APPROVED' || loan.status === 'ACTIVE',
      remarks: loan.adminMessage || loan.rejectionReason,
      message: loan.userMessage,
      createdAt: loan.createdAt,
      updatedAt: loan.approvedAt || loan.createdAt,
      tenureMonths: loan.tenureMonths,
      adminMessage: loan.adminMessage,
      rejectionReason: loan.rejectionReason,
      approvedAt: loan.approvedAt,
      installments: loan.installments // Map installments
    } as CreditRequestDTO;
  } catch (error: any) {
    console.error('[createLoanRequest] Error:', error);
    if (error.response) {
      console.error('[createLoanRequest] Response Data:', JSON.stringify(error.response.data));
    }
    throw error;
  }
}

export async function getLoanRequests(userId: number): Promise<CreditRequestDTO[]> {
  try {
    const url = `/credit-loan/user/${userId}`;
    console.log(`[getLoanRequests] GET ${url} (userId type: ${typeof userId}, value: ${userId})`);

    const res = await walletApi.get<any[]>(url);

    // Log success for debugging
    console.log(`[getLoanRequests] Success. Found ${res.data?.length} loans.`);

    return res.data.map(loan => ({
      id: loan.loanId,
      userId: loan.userId,
      amount: loan.amount,
      requestedAmount: loan.amount,
      approvedAmount: loan.approvedAmount,
      currentLoanAmount: loan.amount,
      status: loan.status,
      isAccepted: loan.status === 'APPROVED' || loan.status === 'ACTIVE',
      remarks: loan.adminMessage || loan.rejectionReason,
      message: loan.userMessage,
      createdAt: loan.createdAt,
      updatedAt: loan.approvedAt || loan.createdAt,
      tenureMonths: loan.tenureMonths,
      adminMessage: loan.adminMessage,
      rejectionReason: loan.rejectionReason,
      approvedAt: loan.approvedAt,
      installments: loan.installments // Map installments
    }));
  } catch (error: any) {
    console.error('[getLoanRequests] Error details:', error.message);
    if (error.response) {
      console.error('[getLoanRequests] Response status:', error.response.status);
      console.error('[getLoanRequests] Response body:', JSON.stringify(error.response.data));
    }
    throw error;
  }
}

export async function acceptLoanRequest(
  requestId: number,
  approvedAmount?: number,
  message?: string
): Promise<CreditRequestDTO> {
  try {
    // Endpoint: POST /credit-loan/admin/{id}/approve
    console.log(`[acceptLoanRequest] POST /credit-loan/admin/${requestId}/approve`);
    const res = await walletApi.post<any>(
      `/credit-loan/admin/${requestId}/approve`,
      {
        approvedAmount,
        adminMessage: message,
      }
    );

    // Return mapped DTO... reusing logic or casting if simple
    return { ...res.data, id: res.data.loanId };
  } catch (error: any) {
    console.error('[acceptLoanRequest] Error:', error);
    if (error.response) {
      console.error('[acceptLoanRequest] Response body:', JSON.stringify(error.response.data));
    }
    throw error;
  }
}

export async function rejectLoanRequest(
  requestId: number,
  reason?: string
): Promise<CreditRequestDTO> {
  try {
    console.log(`[rejectLoanRequest] POST /credit-loan/admin/${requestId}/reject`);
    // Endpoint: POST /credit-loan/admin/{id}/reject
    // Payload: Map { "reason": ... }
    const res = await walletApi.post<any>(
      `/credit-loan/admin/${requestId}/reject`,
      { reason: reason || 'No reason provided' }
    );
    return { ...res.data, id: res.data.loanId };
  } catch (error: any) {
    console.error('[rejectLoanRequest] Error:', error);
    if (error.response) {
      console.error('[rejectLoanRequest] Response body:', JSON.stringify(error.response.data));
    }
    throw error;
  }
}

// Note: getCreditWallet endpoint
export async function getCreditWallet(): Promise<CreditWalletDTO> {
  try {
    console.log(`[getCreditWallet] GET /credit-loan/wallet`);
    // Endpoint: GET /credit-loan/wallet
    // Returns Map { userId, currentBalance, activeLoan, loans, hasActiveLoan }
    const res = await walletApi.get<any>(`/credit-loan/wallet`);

    // Map to CreditWalletDTO
    return {
      id: 0, // Mock ID as backend doesn't return wallet ID directly here
      userId: res.data.userId,
      currentBalance: typeof res.data.currentBalance === 'number' ? res.data.currentBalance : 0,
      createdAt: new Date().toISOString(), // Placeholder
      updatedAt: new Date().toISOString()  // Placeholder
    };
  } catch (error: any) {
    console.error('[getCreditWallet] Error:', error.message);
    if (error.response) {
      console.error('[getCreditWallet] Response status:', error.response.status);
      console.error('[getCreditWallet] Response body:', JSON.stringify(error.response.data));
    }
    throw error;
  }
}

// CONSTANTS
export const INVOICE_GENERATION_COST = 10;

// Helper to check sale restriction
export const checkSaleRestriction = async (userId: number): Promise<{ restricted: boolean; reason?: string; showWarning?: boolean; warningMessage?: string }> => {
  try {
    // 1. Get Wallet Balance (Use robust method)
    let balance = 0;
    try {
      balance = await getNewWalletBalance();
      console.log('[checkSaleRestriction] Wallet Balance:', balance);
    } catch (e) {
      console.warn('Failed to fetch wallet balance for restriction check', e);
    }

    // 2. Get Loan Status (Check for Pending/Overdue Installments)
    try {
      const loans = await getLoanRequests(userId);
      // Filter for active/approved loans
      // Filter for active/approved/overdue loans
      const activeLoans = loans.filter(l => ['APPROVED', 'ACTIVE', 'OVERDUE'].includes(l.status));

      for (const loan of activeLoans) {
        if (loan.installments && loan.installments.length > 0) {
          // Find the first installment that is strictly OVERDUE.
          const overdueInstallment = loan.installments.find(i => i.status === 'OVERDUE');

          if (overdueInstallment) {
            console.log('[checkSaleRestriction] Found overdue installment:', overdueInstallment);

            // Handle date parsing robustly
            const dueDateStr = overdueInstallment.dueDate;
            // Assuming dueDate is YYYY-MM-DD or ISO string.
            const dueDate = new Date(dueDateStr);
            const today = new Date();

            // Check if date is valid
            if (isNaN(dueDate.getTime())) {
              console.warn('[checkSaleRestriction] Invalid due date:', dueDateStr);
              continue;
            }

            // Calculate difference in milliseconds
            const diffTime = today.getTime() - dueDate.getTime();

            // If diffTime is negative, it means due date is in future
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            console.log(`[checkSaleRestriction] Due Date: ${dueDate.toISOString()}, Today: ${today.toISOString()}, DiffDays: ${diffDays}`);

            // Strict Block: Overdue > 7 days
            if (diffDays > 7) {
              return {
                restricted: true,
                reason: `Loan installment OVERDUE by ${diffDays} days. Access denied until dues are cleared.`,
              };
            }

            // Grace Period (<= 7 days): Warn but allow if balance >= invoice cost
            if (balance < INVOICE_GENERATION_COST) {
              return {
                restricted: true,
                showWarning: true,
                warningMessage: `Insufficient wallet balance (₹${balance}). Please Top-Up to create invoice. Loan status: Overdue.`,
                reason: `Insufficient wallet balance (₹${balance}). Minimum ₹${INVOICE_GENERATION_COST} required to create invoice.`,
              };
            }

            // Allow but with warning flag (for dashboard popup)
            // UPDATE: If user has sufficient balance, DO NOT show the popup (as per user request "popup should go")
            return {
              restricted: false,
              showWarning: false, // Suppress warning if balance is sufficient
              // warningMessage: `Loan installment overdue by ${diffDays} days. Please clear dues within 7 days to avoid suspension.`,
            };
          }
        }

        // Fallback: If Loan is OVERDUE but no specific installment is marked OVERDUE (e.g. manual DB update or data inconsistency)
        if (loan.status === 'OVERDUE') {
          console.log('[checkSaleRestriction] Loan is OVERDUE but no specific installment found. Triggering warning.');
          // Check balance but PRIORITY is the Loan Warning
          // If balance is low, we restrict, but MESSAGE should be about Loan + Balance
          if (balance < INVOICE_GENERATION_COST) {
            return {
              restricted: true,
              showWarning: true,
              warningMessage: `Action Required: Loan is OVERDUE. Also insufficient balance (₹${balance}). Please pay dues.`,
              reason: `Insufficient wallet balance (₹${balance}). Minimum ₹${INVOICE_GENERATION_COST} required.`,
            };
          }

          return {
            restricted: false,
            showWarning: false, // Suppress warning if balance is sufficient
            // warningMessage: `Your loan is marked OVERDUE. Please clear dues immediately to avoid suspension.`,
          };
        }
      }
    } catch (e) {
      console.warn('Failed to fetch loans for restriction check', e);
    }

    // 3. Basic Balance Check (if no overdue loans)
    if (balance < INVOICE_GENERATION_COST) {
      return {
        restricted: true,
        reason: `Insufficient wallet balance (₹${balance}). Minimum ₹${INVOICE_GENERATION_COST} required to create invoice.`,
      };
    }

    return { restricted: false };
  } catch (error) {
    console.error('Error checking sale restriction:', error);
    return { restricted: false }; // Fail safe: allow sale if check fails
  }
};
