package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class WalletTransactionDTO {
    private Long transactionId;
    private Long userId;
    private BigDecimal amount;
    private String type;
    private String subType;
    private String description;
    private String referenceId;
    private String transactionGroup;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
