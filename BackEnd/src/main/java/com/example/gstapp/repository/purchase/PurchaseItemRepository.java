package com.example.gstapp.repository.purchase;

import com.example.gstapp.model.purchase.PurchaseItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

/**
 * Repository for PurchaseItem entity.
 * Provides methods to query purchase items by purchase ID.
 */
@Repository
public interface PurchaseItemRepository extends JpaRepository<PurchaseItem, Long> {

    /**
     * Find all purchase items for a specific purchase
     * 
     * @param purchaseId The purchase ID
     * @return List of purchase items
     */
    List<PurchaseItem> findByPurchaseId(Long purchaseId);

    /**
     * Delete all purchase items for a specific purchase
     * 
     * @param purchaseId The purchase ID
     */
    void deleteByPurchaseId(Long purchaseId);
}
