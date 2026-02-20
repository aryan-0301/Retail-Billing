import apiClient, { walletApiClient } from '../api-client'
import axios from 'axios'

// KYC interface matching backend KYC model
interface Kyc {
  id: number
  aadhaarFullName: string | null
  aadhaarVerified: boolean | null
  verified: boolean | null
  verificationStatus: string | null
  [key: string]: any // Allow other fields
}

// User interface matching backend User model
interface User {
  id: number
  username: string
  email: string
  phoneNumber: string | null
  kyc: Kyc | null
  [key: string]: any // Allow other fields
}

// Authentication DTOs
export interface AdminLoginRequest {
  username: string
  password?: string
}

export interface AdminSendOtpRequest {
  username: string
}

export interface AdminChangePasswordRequest {
  username: string
  newPassword?: string
  otp?: string
}

export interface AuthResponse {
  message: string
  adminId?: number
  username?: string
  email?: string
}

// Helper function to fetch user details from main backend
// Endpoint is now public (no authentication required) for Admin Panel use
const fetchUserDetails = async (userId: number): Promise<{ username: string; email: string; phoneNumber: string | null; kycName: string | null } | null> => {
  try {
    // Main backend URL - defaults to dev port 9090, can be overridden via env var
    const backendUrl = import.meta.env.VITE_BACKEND_URL || 'http://localhost:9090'

    const response = await axios.get<User>(`${backendUrl}/api/v1/auth/user/id/${userId}`, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 5000 // 5 second timeout to avoid hanging
    })

    // Extract KYC name if available
    const kycName = response.data.kyc?.aadhaarFullName || null

    return {
      username: response.data.username || `User ${userId}`,
      email: response.data.email || `user${userId}@example.com`,
      phoneNumber: response.data.phoneNumber || null,
      kycName: kycName
    }
  } catch (error: any) {
    // Check if it's a connection error (backend not running)
    const isConnectionError = error?.code === 'ERR_NETWORK' ||
      error?.message?.includes('ERR_CONNECTION_REFUSED') ||
      error?.message?.includes('Network Error')

    if (isConnectionError) {
      console.warn(`Backend server not accessible at http://localhost:9090. Please ensure the backend is running.`)
    } else {
      const errorMessage = error?.response?.status === 404
        ? `User with ID ${userId} not found in database`
        : error?.response?.status === 401
          ? `Authentication failed`
          : error?.message || 'Unknown error'

      console.warn(`Failed to fetch user details for userId ${userId}:`, errorMessage)
      if (error?.response?.status) {
        console.warn(`  HTTP Status: ${error.response.status}`)
      }
    }
    // Return null to indicate failure - caller will use fallback values
    return null
  }
}

export interface CreditRequest {
  id: number
  requestNumber: string
  userId: number
  userName: string
  actualUsername: string // Store the actual username field separately
  userPhoneNumber: string | null
  userEmail: string
  requestedAmount: number
  currentLoanAmount: number
  walletBalance: number
  amountExceedsWallet: boolean
  status: string
  isAccepted: boolean
  remarks: string | null
  approvedAmount?: number
  purpose: string | null
  tenureMonths: number
  createdAt: string
  updatedAt: string
  /** Bank account number (when provided by backend) */
  bankAccountNumber?: string | null
  /** IFSC code (when provided by backend) */
  ifscCode?: string | null
  /** Transaction ID (set by admin, persisted by backend) */
  transactionId?: string | null
}

export interface TransactionHistory {
  id: number
  userId: number
  userName: string
  actualUsername: string // Store the actual username field separately
  userPhoneNumber: string | null
  userEmail: string
  invoiceNumber: string | null
  requestNumber: string | null
  date: string
  time: string
  commissionAmount: number
  totalAmountOfSale: number
  walletBalance?: number
  transactionType: string
  purpose: string | null
  remarks?: string | null
  createdAt: string
  approvedAt?: string | null
  nextEmiDate?: string | null
  paymentHistory?: {
    date: string
    amount: number
    status: 'PAID' | 'PENDING' | 'OVERDUE'
  }[]
}

// EMI/Installment from backend (InstallmentDTO)
export interface InstallmentItem {
  installmentId: number
  installmentNumber: number
  emiAmount: number
  dueDate: string
  paidDate: string | null
  status: 'PENDING' | 'PAID' | 'OVERDUE' | 'ONHOLD'
}

// Backend DTO (for internal mapping)
interface LoanResponse {
  loanId: number
  userId: number
  amount: number
  approvedAmount: number | null
  tenureMonths: number
  status: string
  rejectionReason: string | null
  adminMessage: string | null
  userMessage: string | null
  createdAt: string
  approvedAt: string | null
  transactionId?: string | null
  installments: InstallmentItem[] | null
}

// Get loan with EMI schedule (installments) by loan ID – for Transaction modal EMI tab
// Tries GET /admin/{id} first; if 404 (endpoint missing or loan not found), falls back to /admin/all and finds the loan
export const getLoanWithInstallments = async (loanId: number): Promise<{ installments: InstallmentItem[] | null }> => {
  try {
    const response = await walletApiClient.get<LoanResponse>(`/credit-loan/admin/${loanId}`)
    return { installments: response.data.installments || null }
  } catch (err: unknown) {
    const status = (err as { response?: { status?: number } })?.response?.status
    if (status === 404) {
      // Endpoint may not exist yet or loan not found: fallback to /admin/all and find by id
      const { data } = await walletApiClient.get<LoanResponse[]>('/credit-loan/admin/all')
      const loan = data?.find((l) => Number(l.loanId) === Number(loanId))
      return { installments: loan?.installments || null }
    }
    throw err
  }
}

// Get all loan requests for Loan Requests page
// Backend `/pending` returns only loans that are still PENDING (not ONHOLD/APPROVED/REJECTED)
export const getAllLoanRequests = async (): Promise<CreditRequest[]> => {
  try {
    const response = await walletApiClient.get<LoanResponse[]>('/credit-loan/admin/pending')

    // Fetch user details for all loans in parallel
    const userDetailsPromises = response.data.map(loan => fetchUserDetails(loan.userId))
    const userDetailsResults = await Promise.all(userDetailsPromises)

    // Map backend response to frontend model with actual user data
    return response.data.map((loan, index) => {
      const userDetails = userDetailsResults[index]
      return {
        id: loan.loanId,
        requestNumber: `REQ${loan.loanId}`,
        userId: loan.userId,
        userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
        actualUsername: userDetails?.username || `user_${loan.userId}`,
        userPhoneNumber: userDetails?.phoneNumber || null,
        userEmail: userDetails?.email || `user${loan.userId}@example.com`,
        requestedAmount: loan.amount,
        currentLoanAmount: 0,
        walletBalance: 0,
        amountExceedsWallet: false,
        status: loan.status,
        isAccepted: loan.status === 'APPROVED',
        remarks: loan.adminMessage,
        approvedAmount: loan.approvedAmount || undefined,
        purpose: loan.userMessage,
        tenureMonths: loan.tenureMonths,
        createdAt: loan.createdAt,
        updatedAt: loan.createdAt,
        transactionId: loan.transactionId ?? undefined
      }
    })
  } catch (error) {
    console.error('Error fetching loan requests:', error)
    throw error
  }
}

// Get all processed loans (APPROVED, REJECTED, ONHOLD) for Transactions page
export const getProcessedLoans = async (): Promise<CreditRequest[]> => {
  try {
    const response = await walletApiClient.get<LoanResponse[]>('/credit-loan/admin/all')

    // Filter for APPROVED, REJECTED and ONHOLD loans
    const processedLoans = response.data.filter(loan => {
      const status = (loan.status || '').toUpperCase()
      return (
        status === 'APPROVED' ||
        status === 'REJECTED' ||
        status === 'ONHOLD' ||
        status === 'ON_HOLD'
      )
    })

    // Fetch user details for all loans in parallel
    const userDetailsPromises = processedLoans.map(loan => fetchUserDetails(loan.userId))
    const userDetailsResults = await Promise.all(userDetailsPromises)

    // Map backend response to frontend model with actual user data
    return processedLoans.map((loan, index) => {
      const status = (loan.status || '').toUpperCase()
      const isApproved = status === 'APPROVED'
      const isRejected = status === 'REJECTED'
      const userDetails = userDetailsResults[index]

      return {
        id: loan.loanId,
        requestNumber: `REQ${loan.loanId}`,
        userId: loan.userId,
        userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
        actualUsername: userDetails?.username || `user_${loan.userId}`,
        userPhoneNumber: userDetails?.phoneNumber || null,
        userEmail: userDetails?.email || `user${loan.userId}@example.com`,
        requestedAmount: loan.amount,
        currentLoanAmount: 0,
        walletBalance: 0,
        amountExceedsWallet: false,
        status: loan.status,
        isAccepted: isApproved,
        // For approved: adminMessage, for rejected: rejectionReason, for on-hold: adminMessage (if any)
        remarks: isRejected ? loan.rejectionReason : loan.adminMessage,
        approvedAmount: loan.approvedAmount || undefined,
        purpose: loan.userMessage,
        tenureMonths: loan.tenureMonths,
        createdAt: loan.createdAt,
        updatedAt: loan.approvedAt || loan.createdAt,
        transactionId: loan.transactionId ?? undefined
      }
    })
  } catch (error) {
    console.error('Error fetching processed loans:', error)
    throw error
  }
}

// Get loan requests by status
export const getLoanRequestsByStatus = async (status: string): Promise<CreditRequest[]> => {
  // Currently backend only supports specific endpoints, not a generic search by status
  // We can filter on client side if needed, or implement new backend endpoint
  // For now, we reuse pending for 'PENDING' or fetch all
  try {
    let url = '/credit-loan/admin/all'
    if (status === 'PENDING') {
      url = '/credit-loan/admin/pending'
    }

    const response = await walletApiClient.get<LoanResponse[]>(url)

    let loans = response.data
    if (status !== 'ALL' && status !== 'PENDING') {
      loans = loans.filter(l => l.status === status)
    }

    // Fetch user details for all loans in parallel
    const userDetailsPromises = loans.map(loan => fetchUserDetails(loan.userId))
    const userDetailsResults = await Promise.all(userDetailsPromises)

    return loans.map((loan, index) => {
      const userDetails = userDetailsResults[index]
      return {
        id: loan.loanId,
        requestNumber: `REQ${loan.loanId}`,
        userId: loan.userId,
        userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
        actualUsername: userDetails?.username || `user_${loan.userId}`,
        userPhoneNumber: userDetails?.phoneNumber || null,
        userEmail: userDetails?.email || `user${loan.userId}@example.com`,
        requestedAmount: loan.amount,
        currentLoanAmount: 0,
        walletBalance: 0,
        amountExceedsWallet: false,
        status: loan.status,
        isAccepted: loan.status === 'APPROVED',
        remarks: loan.adminMessage,
        approvedAmount: loan.approvedAmount || undefined,
        purpose: loan.userMessage,
        tenureMonths: loan.tenureMonths,
        createdAt: loan.createdAt,
        updatedAt: loan.createdAt,
        transactionId: loan.transactionId ?? undefined
      }
    })
  } catch (error) {
    console.error('Error fetching loans by status:', error)
    throw error
  }
}

// Accept a loan request
export const acceptLoanRequest = async (id: number, amount: number, remarks?: string): Promise<CreditRequest> => {
  try {
    const response = await walletApiClient.post<LoanResponse>(`/credit-loan/admin/${id}/approve`, {
      approvedAmount: amount,
      message: remarks
    })

    const loan = response.data
    const userDetails = await fetchUserDetails(loan.userId)

    return {
      id: loan.loanId,
      requestNumber: `REQ${loan.loanId}`,
      userId: loan.userId,
      userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
      actualUsername: userDetails?.username || `user_${loan.userId}`,
      userPhoneNumber: userDetails?.phoneNumber || null,
      userEmail: userDetails?.email || `user${loan.userId}@example.com`,
      requestedAmount: loan.amount,
      currentLoanAmount: 0,
      walletBalance: 0,
      amountExceedsWallet: false,
      status: loan.status,
      isAccepted: loan.status === 'APPROVED',
      remarks: loan.adminMessage,
      approvedAmount: loan.approvedAmount || undefined,
      purpose: loan.userMessage,
      tenureMonths: loan.tenureMonths,
      createdAt: loan.createdAt,
      updatedAt: loan.approvedAt || loan.createdAt,
      transactionId: loan.transactionId ?? undefined
    }
  } catch (error) {
    console.error('Error accepting loan:', error)
    throw error
  }
}

// Reject a loan request
export const rejectLoanRequest = async (id: number, remarks?: string): Promise<CreditRequest> => {
  try {
    const response = await walletApiClient.post<LoanResponse>(`/credit-loan/admin/${id}/reject`, {
      reason: remarks
    })

    const loan = response.data
    const userDetails = await fetchUserDetails(loan.userId)

    return {
      id: loan.loanId,
      requestNumber: `REQ${loan.loanId}`,
      userId: loan.userId,
      userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
      actualUsername: userDetails?.username || `user_${loan.userId}`,
      userPhoneNumber: userDetails?.phoneNumber || null,
      userEmail: userDetails?.email || `user${loan.userId}@example.com`,
      requestedAmount: loan.amount,
      currentLoanAmount: 0,
      walletBalance: 0,
      amountExceedsWallet: false,
      status: loan.status,
      isAccepted: loan.status === 'APPROVED',
      remarks: loan.adminMessage,
      approvedAmount: loan.approvedAmount || undefined,
      purpose: loan.userMessage,
      tenureMonths: loan.tenureMonths,
      createdAt: loan.createdAt,
      updatedAt: loan.approvedAt || loan.createdAt,
      transactionId: loan.transactionId ?? undefined
    }
  } catch (error) {
    console.error('Error rejecting loan:', error)
    throw error
  }
}

// Put a loan request on hold
export const holdLoanRequest = async (id: number, remarks?: string): Promise<CreditRequest> => {
  try {
    const response = await walletApiClient.post<LoanResponse>(`/credit-loan/admin/${id}/onhold`, {
      message: remarks || null
    })

    const loan = response.data
    const userDetails = await fetchUserDetails(loan.userId)

    return {
      id: loan.loanId,
      requestNumber: `REQ${loan.loanId}`,
      userId: loan.userId,
      userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
      actualUsername: userDetails?.username || `user_${loan.userId}`,
      userPhoneNumber: userDetails?.phoneNumber || null,
      userEmail: userDetails?.email || `user${loan.userId}@example.com`,
      requestedAmount: loan.amount,
      currentLoanAmount: 0,
      walletBalance: 0,
      amountExceedsWallet: false,
      status: loan.status,
      isAccepted: loan.status === 'APPROVED',
      remarks: loan.adminMessage,
      approvedAmount: loan.approvedAmount || undefined,
      purpose: loan.userMessage,
      tenureMonths: loan.tenureMonths,
      createdAt: loan.createdAt,
      updatedAt: loan.createdAt,
      transactionId: loan.transactionId ?? undefined
    }
  } catch (error) {
    console.error('Error holding loan:', error)
    throw error
  }
}

/** Update transaction ID for a loan (persisted by backend). */
export const updateTransactionId = async (loanId: number, transactionId: string): Promise<CreditRequest> => {
  const response = await walletApiClient.patch<LoanResponse>(`/credit-loan/admin/${loanId}/transaction-id`, {
    transactionId: transactionId.trim() || null
  })
  const loan = response.data
  const userDetails = await fetchUserDetails(loan.userId)
  return {
    id: loan.loanId,
    requestNumber: `REQ${loan.loanId}`,
    userId: loan.userId,
    userName: userDetails?.kycName || userDetails?.username || `User ${loan.userId}`,
    actualUsername: userDetails?.username || `user_${loan.userId}`,
    userPhoneNumber: userDetails?.phoneNumber || null,
    userEmail: userDetails?.email || `user${loan.userId}@example.com`,
    requestedAmount: loan.amount,
    currentLoanAmount: 0,
    walletBalance: 0,
    amountExceedsWallet: false,
    status: loan.status,
    isAccepted: loan.status === 'APPROVED',
    remarks: loan.adminMessage,
    approvedAmount: loan.approvedAmount || undefined,
    purpose: loan.userMessage,
    tenureMonths: loan.tenureMonths,
    createdAt: loan.createdAt,
    updatedAt: loan.approvedAt || loan.createdAt,
    transactionId: loan.transactionId ?? undefined
  }
}

// Get all transactions
export const getAllTransactions = async (): Promise<TransactionHistory[]> => {
  // Placeholder implementing dummy data as backend transaction endpoint is not fully clear yet
  // Returning empty array or dummy for now to prevent errors in other pages
  return []
}

// Fetch user balance for Admin Panel
// Endpoint: /api/kyc/fetch-balance?user_id={userId}
export const getUserBalance = async (userId: number): Promise<{ walletBalance: number }> => {
  try {
    const response = await apiClient.get<{ walletBalance: number }>('/api/kyc/fetch-balance', {
      params: { user_id: userId }
    })
    return response.data
  } catch (error) {
    console.error('Error fetching user balance:', error)
    throw error
  }
}

/**
 * Download weekly approved loan CSV from wallet-service backend.
 *
 * Backend endpoint:
 *   GET /api/v1/wallet/reports/weekly/export
 *   - Optional query params:
 *       startDate (ISO_LOCAL_DATE_TIME, e.g. 2025-02-01T00:00:00)
 *       endDate   (ISO_LOCAL_DATE_TIME, e.g. 2025-02-07T23:59:59)
 *   - Returns: text/csv as attachment
 */
export const downloadWeeklyApprovedLoansCsv = async (options?: {
  startDate?: string
  endDate?: string
}): Promise<Blob> => {
  const params: Record<string, string> = {}

  if (options?.startDate) {
    params.startDate = options.startDate
  }
  if (options?.endDate) {
    params.endDate = options.endDate
  }

  const response = await walletApiClient.get<Blob>('/api/v1/wallet/reports/weekly/export', {
    params,
    responseType: 'blob',
  })

  return response.data
}

export interface ExportHistory {
  id: number
  fromDate: string
  toDate: string
  exportedAt: string
}

export const getExportHistory = async (): Promise<ExportHistory[]> => {
  const response = await walletApiClient.get<ExportHistory[]>('/api/v1/wallet/export-history/all')
  return response.data
}

// ==========================================
// Admin Authentication APIs
// ==========================================

export const adminLogin = async (credentials: AdminLoginRequest): Promise<AuthResponse> => {
  try {
    const response = await apiClient.post<AuthResponse>('/api/v1/admin/login', credentials)
    return response.data
  } catch (error) {
    console.error('Error logging in:', error)
    throw error
  }
}

export const sendOtp = async (username: string): Promise<AuthResponse> => {
  try {
    const payload: AdminSendOtpRequest = { username }
    const response = await apiClient.post<AuthResponse>('/api/v1/admin/send-otp', payload)
    return response.data
  } catch (error) {
    console.error('Error sending OTP:', error)
    throw error
  }
}

export const changePasswordWithOtp = async (data: AdminChangePasswordRequest): Promise<AuthResponse> => {
  try {
    const response = await apiClient.post<AuthResponse>('/api/v1/admin/change-password', data)
    return response.data
  } catch (error) {
    console.error('Error changing password:', error)
    throw error
  }
}
