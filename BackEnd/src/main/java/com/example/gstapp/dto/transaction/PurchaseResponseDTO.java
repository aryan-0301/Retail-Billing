package com.example.gstapp.dto.transaction;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PurchaseResponseDTO {
    private Long id;
    private String billNo;
    private LocalDate purchaseDate;
    private com.example.gstapp.dto.customer.SupplierResponseDTO supplier;
    private List<PurchaseItemResponseDTO> items;
    private BigDecimal totalAmount;
    private BigDecimal balanceDue;
}