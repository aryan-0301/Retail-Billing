package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CombinedLoanReportDTO {
    private Long loanId;
    private BigDecimal approvedAmount;
    private String username;
    private String phoneNumber;
    private String aadhaarFullName;
    private String bankAccountNumber;
    private String ifscCode;
}
