package com.example.gstapp.model.purchase;

import com.example.gstapp.model.inventory.Item;
import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Entity representing individual items in a purchase transaction.
 * This table stores item-level details (quantity, rate, amount) for each
 * purchase.
 */
@Entity
@Table(name = "purchase_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PurchaseItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "purchase_id", nullable = false)
    private Purchase purchase;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "item_id", nullable = false)
    private Item item;

    @Column(precision = 15, scale = 2)
    private BigDecimal quantity;

    @Column(precision = 15, scale = 2)
    private BigDecimal rate;

    @Column(precision = 15, scale = 2)
    private BigDecimal amount;

    @Column(precision = 5, scale = 2)
    private BigDecimal discountPercent;

    @Column(precision = 12, scale = 2)
    private BigDecimal discountAmount;

    /**
     * Calculate amount based on quantity, rate, and discount
     * Formula: amount = (quantity * rate) - discount_amount OR (quantity * rate) *
     * (1 - discount_percent/100)
     */
    public void calculateAmount() {
        if (quantity != null && rate != null) {
            BigDecimal baseAmount = quantity.multiply(rate);

            // Apply percentage discount if present
            if (discountPercent != null && discountPercent.compareTo(BigDecimal.ZERO) > 0) {
                BigDecimal discountMultiplier = BigDecimal.ONE.subtract(
                        discountPercent.divide(new BigDecimal("100")));
                this.amount = baseAmount.multiply(discountMultiplier);
                this.discountAmount = baseAmount.subtract(this.amount);
            }
            // Apply fixed discount if present
            else if (discountAmount != null && discountAmount.compareTo(BigDecimal.ZERO) > 0) {
                this.amount = baseAmount.subtract(discountAmount);
            }
            // No discount
            else {
                this.amount = baseAmount;
            }
        }
    }
}
