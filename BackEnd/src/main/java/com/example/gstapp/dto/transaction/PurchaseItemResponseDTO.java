package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseItemResponseDTO {
    private Long id; // PurchaseItem ID
    private Long itemId; // Master Item ID
    private String name;
    private String code;
    private BigDecimal quantity;
    private String primaryUnit;
    private BigDecimal purchasePrice; // rate
    private BigDecimal taxRate;
    private String hsnSacCode;

    // Transaction specific fields
    private BigDecimal discountPercent;
    private BigDecimal discountAmount;
    private BigDecimal amount;
}
