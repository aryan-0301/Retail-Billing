package com.example.wallet_service.service;

import com.example.wallet_service.Repository.LoanInstallmentRepository;
import com.example.wallet_service.Repository.WalletRepository;
import com.example.wallet_service.dto.CommissionDeductionResponse;
import com.example.wallet_service.dto.LoanEmiDeductionRequest;
import com.example.wallet_service.dto.PendingEmiCheckResponse;
import com.example.wallet_service.enums.InstallmentStatus;
import com.example.wallet_service.model.LoanInstallment;
import com.example.wallet_service.model.Wallet;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmiCheckService {

        private final LoanInstallmentRepository installmentRepository;
        private final WalletRepository walletRepository;
        private final WalletService walletService;

        @Transactional
        public PendingEmiCheckResponse checkAndDeductPendingEmi(Long userId) {
                log.info("Checking for pending EMI for user: {}", userId);

                List<LoanInstallment> pendingInstallments = installmentRepository
                                .findPendingOrOverdueByUserIdAndDueDate(userId, LocalDate.now());

                if (pendingInstallments.isEmpty()) {
                        log.info("No pending EMI found for user: {}", userId);
                        return PendingEmiCheckResponse.builder()
                                        .hasPendingEmi(false)
                                        .canProceed(true)
                                        .message("No pending EMI")
                                        .build();
                }

                boolean allPaid = true;
                StringBuilder failureReason = new StringBuilder();
                BigDecimal processedEmiAmount = BigDecimal.ZERO;
                BigDecimal finalShortfall = BigDecimal.ZERO;

                // Process all pending installments
                for (LoanInstallment pendingEmi : pendingInstallments) {
                        BigDecimal emiAmount = pendingEmi.getEmiAmount();

                        log.info("Found pending EMI: loanId={}, installment={}, amount={}, dueDate={}",
                                        pendingEmi.getLoan().getId(),
                                        pendingEmi.getInstallmentNumber(),
                                        emiAmount,
                                        pendingEmi.getDueDate());

                        // Refresh wallet balance for each iteration (in case previous iteration
                        // deducted money)
                        // Wait, for transactional consistency, we should fetch once or update logic?
                        // Better to fetch fresh or use tracked balance.
                        // Ideally we fetch fresh wallet state or use deduction response.

                        Wallet wallet = walletRepository
                                        .findTopByUserIdOrderByCreatedAtDesc(userId)
                                        .orElse(null);

                        if (wallet == null || wallet.getBalance().compareTo(emiAmount) < 0) {
                                BigDecimal currentBalance = (wallet != null) ? wallet.getBalance() : BigDecimal.ZERO;
                                BigDecimal shortfall = emiAmount.subtract(currentBalance);

                                log.warn("Insufficient balance for EMI: required={}, available={}, shortfall={}",
                                                emiAmount, currentBalance, shortfall);

                                allPaid = false;
                                finalShortfall = shortfall;
                                failureReason.append(String.format("Loan %d (Amt: %s) - Insufficient Balance; ",
                                                pendingEmi.getLoan().getId(), emiAmount));
                                continue; // Continue to see if we can pay others? Or stop?
                                // User requested: "money should get deducted with invoice still blocked".
                                // So we continue to try paying.
                        }

                        log.info("Sufficient balance available. Auto-deducting EMI: amount={}", emiAmount);

                        LoanEmiDeductionRequest emiRequest = LoanEmiDeductionRequest.builder()
                                        .userId(userId)
                                        .loanId(pendingEmi.getLoan().getId())
                                        .installmentNumber(pendingEmi.getInstallmentNumber())
                                        .emiAmount(emiAmount)
                                        .build();

                        CommissionDeductionResponse deductionResponse = walletService.deductLoanEmi(emiRequest);

                        if (deductionResponse.isSuccess()) {
                                pendingEmi.setStatus(InstallmentStatus.PAID);
                                pendingEmi.setPaidDate(LocalDate.now());
                                installmentRepository.save(pendingEmi);
                                processedEmiAmount = processedEmiAmount.add(emiAmount);

                                log.info("EMI auto-deducted and installment marked as PAID: loanId={}, installment={}",
                                                pendingEmi.getLoan().getId(), pendingEmi.getInstallmentNumber());
                        } else {
                                log.error("Failed to auto-deduct EMI: {}", deductionResponse.getMessage());
                                allPaid = false;
                                failureReason.append(String.format("Loan %d - Deduction Failed: %s; ",
                                                pendingEmi.getLoan().getId(), deductionResponse.getMessage()));
                        }
                }

                if (!allPaid) {
                        return PendingEmiCheckResponse.builder()
                                        .hasPendingEmi(true)
                                        .canProceed(false)
                                        .message("Failed to clear all blocked EMIs: " + failureReason.toString())
                                        .shortfall(finalShortfall) // Last shortfall check
                                        .build();
                }

                return PendingEmiCheckResponse.builder()
                                .hasPendingEmi(true)
                                .canProceed(true)
                                .emiDeducted(true)
                                .message("All pending EMIs auto-deducted (Total: ₹" + processedEmiAmount
                                                + "). You can now proceed.")
                                .build();
        }
}