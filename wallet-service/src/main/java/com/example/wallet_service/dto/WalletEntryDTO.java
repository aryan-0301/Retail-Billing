package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WalletEntryDTO {
    private Long id;
    private Long userId;
    private BigDecimal balance;
    private BigDecimal amount;
    private BigDecimal commission;
    private Long invoiceId;
    private Long loanId;
    private Integer installmentNumber;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
