package com.example.wallet_service.service;

import com.example.wallet_service.client.BackEndClient;
import com.example.wallet_service.dto.CombinedLoanReportDTO;
import com.example.wallet_service.dto.RetailDataDTO;
import com.example.wallet_service.enums.LoanStatus;
import com.example.wallet_service.model.CreditLoan;
import com.example.wallet_service.Repository.CreditLoanRepository;
//import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class ReportService {

    private final CreditLoanRepository creditLoanRepository;
    private final BackEndClient backEndClient;

//    @CircuitBreaker(name = "backendService", fallbackMethod = "fallbackGetLoanReport")
    public CombinedLoanReportDTO getLoanReport(Long loanId, String authToken) {
        log.info("Fetching report for Loan ID: {}", loanId);

        // 1. Fetch Loan Data from wallet_db
        CreditLoan loan = creditLoanRepository.findById(loanId)
                .orElseThrow(() -> new RuntimeException("Loan not found with ID: " + loanId));

        // 2. Fetch User & KYC Data from BackEnd via Feign
        RetailDataDTO retailData = backEndClient.getLoanUserKycData(loanId, loan.getUserId());

        // 3. Merge & Return
        return mapToCombinedDTO(loan, retailData);
    }

    // Fallback method
    public CombinedLoanReportDTO fallbackGetLoanReport(Long loanId, String authToken, Throwable t) {
        log.error("Circuit Breaker Fallback: Failed to fetch data from BackEnd. Reason: {}", t.getMessage());

        // Fetch Loan Data locally (as we still have it)
        CreditLoan loan = creditLoanRepository.findById(loanId)
                .orElseThrow(() -> new RuntimeException("Loan not found with ID: " + loanId));

        // Return Partial Data (Resilience)
        return CombinedLoanReportDTO.builder()
                .loanId(loan.getId())
                .approvedAmount(loan.getApprovedAmount())
                .username("Error: " + t.getMessage())
                .phoneNumber("N/A")
                .aadhaarFullName("N/A")
                .bankAccountNumber("N/A")
                .ifscCode("N/A")
                .build();
    }

    /**
     * Returns approved loans in the given date range as CSV (text/csv).
     * Columns: loanId, username (users), nameAsPerAadhaar (kyc), phoneNumber (users),
     * bankAccountNumber (kyc), ifscCode (kyc), approvedAmount (credit_loan).
     * User/KYC data is fetched from main backend via BackEndClient.
     */
    public byte[] getWeeklyApprovedLoansCsv(LocalDateTime start, LocalDateTime end) {
        List<CreditLoan> loans = creditLoanRepository.findByStatusAndApprovedAtBetween(LoanStatus.APPROVED, start, end);
        log.info("Weekly export: {} approved loans between {} and {}", loans.size(), start, end);

        StringBuilder csv = new StringBuilder();
        csv.append("loanId,username,nameAsPerAadhaar,phoneNumber,bankAccountNumber,ifscCode,approvedAmount\n");

        for (CreditLoan loan : loans) {
            RetailDataDTO retailData = null;
            try {
                retailData = backEndClient.getLoanUserKycData(loan.getId(), loan.getUserId());
            } catch (Exception e) {
                log.warn("Could not fetch user/KYC for loan {}: {}", loan.getId(), e.getMessage());
            }
            csv.append(escapeCsv(loan.getId()));
            csv.append(',').append(escapeCsv(retailData != null ? retailData.getUsername() : ""));
            csv.append(',').append(escapeCsv(retailData != null ? retailData.getAadhaarFullName() : ""));
            csv.append(',').append(escapeCsv(retailData != null ? retailData.getPhoneNumber() : ""));
            csv.append(',').append(escapeCsv(retailData != null ? retailData.getBankAccountNumber() : ""));
            csv.append(',').append(escapeCsv(retailData != null ? retailData.getIfscCode() : ""));
            csv.append(',').append(escapeCsv(loan.getApprovedAmount()));
            csv.append('\n');
        }

        return csv.toString().getBytes(java.nio.charset.StandardCharsets.UTF_8);
    }

    private static String escapeCsv(Object value) {
        if (value == null) return "";
        String s = value.toString();
        if (s.contains(",") || s.contains("\"") || s.contains("\n") || s.contains("\r")) {
            return "\"" + s.replace("\"", "\"\"") + "\"";
        }
        return s;
    }

    private CombinedLoanReportDTO mapToCombinedDTO(CreditLoan loan, RetailDataDTO retailData) {
        return CombinedLoanReportDTO.builder()
                .loanId(loan.getId())
                .approvedAmount(loan.getApprovedAmount())
                .username(retailData != null ? retailData.getUsername() : null)
                .phoneNumber(retailData != null ? retailData.getPhoneNumber() : null)
                .aadhaarFullName(retailData != null ? retailData.getAadhaarFullName() : null)
                .bankAccountNumber(retailData != null ? retailData.getBankAccountNumber() : null)
                .ifscCode(retailData != null ? retailData.getIfscCode() : null)
                .build();
    }
}
