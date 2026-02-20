package com.example.wallet_service.controller;

import com.example.wallet_service.dto.CommissionDeductionRequest;
import com.example.wallet_service.dto.CommissionDeductionResponse;
import com.example.wallet_service.dto.LoanEmiDeductionRequest;
import com.example.wallet_service.dto.LoanInstallmentDTO;
import com.example.wallet_service.dto.WalletTransactionDTO;
import com.example.wallet_service.Repository.LoanInstallmentRepository;
import com.example.wallet_service.Repository.WalletTransactionRepository;
import com.example.wallet_service.service.WalletService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/wallet")
@RequiredArgsConstructor
@Slf4j
public class WalletDeductionController {

    private final WalletService walletService;
    private final WalletTransactionRepository walletTransactionRepository;
    private final LoanInstallmentRepository loanInstallmentRepository;

    /**
     * Deduct commission when invoice is created
     */
    @PostMapping("/deduct/invoice-commission")
    public ResponseEntity<CommissionDeductionResponse> deductInvoiceCommission(
            @RequestBody CommissionDeductionRequest request) {

        log.info("Received invoice commission deduction request: {}", request);

        CommissionDeductionResponse response = walletService.deductInvoiceCommission(request);

        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Deduct EMI for loan installment
     */
    @PostMapping("/deduct/loan-emi")
    public ResponseEntity<CommissionDeductionResponse> deductLoanEmi(
            @RequestBody LoanEmiDeductionRequest request) {

        log.info("Received loan EMI deduction request: {}", request);

        CommissionDeductionResponse response = walletService.deductLoanEmi(request);

        if (response.isSuccess()) {
            return ResponseEntity.ok(response);
        } else {
            return ResponseEntity.badRequest().body(response);
        }
    }

    /**
     * Get wallet balance for the authenticated user
     */
    @GetMapping("/balance")
    public ResponseEntity<BigDecimal> getBalance(java.security.Principal principal) {
        Long userId = Long.parseLong(principal.getName());
        log.info("Fetching wallet balance for user: {}", userId);
        BigDecimal balance = walletService.getBalance(userId);
        return ResponseEntity.ok(balance);
    }

    /**
     * Get all successful wallet transactions (id, amount, completedAt)
     */
    @GetMapping("/transactions")
    public ResponseEntity<List<WalletTransactionDTO>> getSuccessfulTransactions() {
        log.info("Fetching all successful wallet transactions");
        List<WalletTransactionDTO> transactions = walletTransactionRepository.findByStatus("SUCCESS");
        log.info("Found {} successful transactions", transactions.size());
        return ResponseEntity.ok(transactions);
    }

    /**
     * Get all loan installment details (paidDate, emiAmount, status)
     */
    @GetMapping("/installments")
    public ResponseEntity<List<LoanInstallmentDTO>> getLoanInstallments() {
        log.info("Fetching all loan installment details");
        List<LoanInstallmentDTO> installments = loanInstallmentRepository.findAllInstallmentDetails();
        log.info("Found {} installments", installments.size());
        return ResponseEntity.ok(installments);
    }

    /**
     * Get raw wallet entries (debug/audit)
     */
    @GetMapping("/entries")
    public ResponseEntity<List<com.example.wallet_service.dto.WalletEntryDTO>> getWalletEntries() {
        log.info("Fetching all wallet entries");
        return ResponseEntity.ok(walletService.getWalletEntries());
    }
}
