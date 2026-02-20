package com.example.gstapp.dto.purchase;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * DTO for individual purchase item details
 * Used to return item-level information with quantity, rate, and amount
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseItemDTO {
    private Long id;
    private Long purchaseId;
    private Long itemId;
    private String itemName;
    private String itemCode;
    private BigDecimal quantity;
    private BigDecimal rate;
    private BigDecimal amount;
    private BigDecimal discountPercent;
    private BigDecimal discountAmount;
}
