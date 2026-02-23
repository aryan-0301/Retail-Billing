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
    public ResponseEntity<BigDecimal> getBalance(jakarta.servlet.http.HttpServletRequest request,
            java.security.Principal principal) {
        Long userId = extractUserIdSafely(request, principal);
        log.info("Fetching wallet balance for user: {}", userId);
        BigDecimal balance = walletService.getBalance(userId);
        return ResponseEntity.ok(balance);
    }

    /**
     * Get all successful wallet transactions (id, amount, completedAt) for the
     * authenticated user
     */
    @GetMapping("/transactions")
    public ResponseEntity<List<WalletTransactionDTO>> getSuccessfulTransactions(
            jakarta.servlet.http.HttpServletRequest request, java.security.Principal principal) {
        Long userId = extractUserIdSafely(request, principal);
        log.info("Fetching successful wallet transactions for user: {}", userId);
        List<WalletTransactionDTO> transactions = walletTransactionRepository.findByStatusAndUserId("SUCCESS", userId);
        log.info("Found {} successful transactions for user: {}", transactions.size(), userId);
        return ResponseEntity.ok(transactions);
    }

    /**
     * Get all loan installment details (paidDate, emiAmount, status) for the
     * authenticated user
     */
    @GetMapping("/installments")
    public ResponseEntity<List<LoanInstallmentDTO>> getLoanInstallments(jakarta.servlet.http.HttpServletRequest request,
            java.security.Principal principal) {
        Long userId = extractUserIdSafely(request, principal);
        log.info("Fetching loan installment details for user: {}", userId);
        List<LoanInstallmentDTO> installments = loanInstallmentRepository.findInstallmentDetailsByUserId(userId);
        log.info("Found {} installments for user: {}", installments.size(), userId);
        return ResponseEntity.ok(installments);
    }

    /**
     * Get raw wallet entries (debug/audit) for the authenticated user
     */
    @GetMapping("/entries")
    public ResponseEntity<List<com.example.wallet_service.dto.WalletEntryDTO>> getWalletEntries(
            jakarta.servlet.http.HttpServletRequest request, java.security.Principal principal) {
        Long userId = extractUserIdSafely(request, principal);
        log.info("Fetching wallet entries for user: {}", userId);
        return ResponseEntity.ok(walletService.getWalletEntries(userId));
    }

    @org.springframework.beans.factory.annotation.Autowired
    private com.example.wallet_service.util.JwtUtil jwtUtil;

    private Long extractUserIdSafely(jakarta.servlet.http.HttpServletRequest request,
            java.security.Principal principal) {
        try {
            // First try to parse from principal if it's already a number
            if (principal != null && principal.getName() != null) {
                try {
                    return Long.parseLong(principal.getName());
                } catch (NumberFormatException e) {
                    log.debug("Principal name is not a number, falling back to JWT extraction. Name: {}",
                            principal.getName());
                }
            }

            // Fallback: Extract from JWT token directly
            String authHeader = request.getHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                String userIdStr = jwtUtil.extractUserId(token);
                if (userIdStr != null) {
                    return Long.parseLong(userIdStr);
                }
            }

            throw new RuntimeException("Could not extract user ID from request");
        } catch (Exception e) {
            log.error("Error extracting user ID: {}", e.getMessage());
            throw new RuntimeException("Unauthorized: Could not determine user ID");
        }
    }
}
