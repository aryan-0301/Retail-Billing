package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class LoanInstallmentDTO {
    private Long installmentId;
    private Long loanId;
    private Integer installmentNumber;
    private LocalDate dueDate;
    private String status;
    private BigDecimal amount;
    private LocalDate paidDate;
}
