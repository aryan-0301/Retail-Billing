import { useCallback, useState } from 'react';
import { getUserData } from '../../../utils/auth';
import { getBusinessWallet, getCreditWallet, getNewWalletBalance, getLoanRequests, type BusinessWalletDTO } from '../../../services/walletService';

export const useWallets = () => {
  const [businessWalletBalance, setBusinessWalletBalance] = useState<number>(0);
  const [businessWalletTotalSales, setBusinessWalletTotalSales] = useState<number>(0);
  const [creditWalletBalance, setCreditWalletBalance] = useState<number>(0);

  const loadWallets = useCallback(async () => {
    try {
      const walletResponse = await getBusinessWallet();
      const wallet: BusinessWalletDTO = 'wallet' in walletResponse ? walletResponse.wallet! : (walletResponse as BusinessWalletDTO);
      setBusinessWalletBalance(wallet.currentBalance || 0);
      setBusinessWalletTotalSales(wallet.amount || 0);

      // Attempt to load balance from the new endpoint
      try {
        const newBalance = await getNewWalletBalance();
        console.log('Got new wallet balance:', newBalance);
        if (newBalance !== undefined && newBalance !== null) {
          setBusinessWalletBalance(newBalance);
        }
      } catch (err) {
        console.warn('Failed to fetch balance from /wallet/balance, keeping original:', err);
      }
    } catch (error) {
      console.error('Error loading business wallet:', error);
      setBusinessWalletBalance(0);
      setBusinessWalletTotalSales(0);
    }

    try {
      // Use getLoanRequests to find active loan balance (matching Loan/index.tsx logic)
      const userData = await getUserData();
      if (userData?.id) {
        const loans = await getLoanRequests(userData.id);
        const activeLoan = loans && Array.isArray(loans) ? loans.find((l: any) => {
          const status = l.status ? l.status.toUpperCase() : '';
          return status === 'APPROVED' || status === 'ACTIVE' || status === 'ACCEPTED';
        }) : undefined;

        if (activeLoan) {
          const balance = activeLoan.approvedAmount || activeLoan.amount || 0;
          setCreditWalletBalance(balance);
        } else {
          setCreditWalletBalance(0);
        }
      } else {
        setCreditWalletBalance(0);
      }
    } catch (error: any) {
      console.error('Error loading credit wallet via loans:', error);
      setCreditWalletBalance(0);
    }
  }, []);

  return {
    businessWalletBalance,
    businessWalletTotalSales,
    creditWalletBalance,
    loadWallets,
  };
};
