package com.example.gstapp.service.purchase;

import com.example.gstapp.dto.purchase.PurchaseOrderDTO;
import com.example.gstapp.dto.purchase.PurchaseOrderItemDTO;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.purchase.PurchaseOrder;
import com.example.gstapp.model.purchase.PurchaseOrderItem;
import com.example.gstapp.model.customer.Supplier;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.modelmapper.ModelMapper;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * Component responsible for mapping between PurchaseOrder DTOs and entities.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PurchaseOrderMapper {

    private final ModelMapper modelMapper;

    /**
     * Maps a PurchaseOrderDTO to a PurchaseOrder entity.
     *
     * @param purchaseOrderDTO The DTO to map.
     * @param supplier         The Supplier entity to associate with the purchase
     *                         order.
     * @param itemsMap         A map of item IDs to Item entities.
     * @return The mapped PurchaseOrder entity.
     */
    public PurchaseOrder toEntity(PurchaseOrderDTO purchaseOrderDTO, Supplier supplier, Map<Long, Item> itemsMap) {
        log.debug("Mapping PurchaseOrderDTO to PurchaseOrder entity for supplier: {}", supplier.getName());
        PurchaseOrder purchaseOrder = modelMapper.map(purchaseOrderDTO, PurchaseOrder.class);
        purchaseOrder.setSupplier(supplier);
        purchaseOrder.setPartyName(supplier.getName());

        List<PurchaseOrderItem> purchaseOrderItems = new ArrayList<>();

        if (purchaseOrderDTO.getItems() != null) {
            for (PurchaseOrderItemDTO purchaseOrderItemDTO : purchaseOrderDTO.getItems()) {
                Item itemEntity = itemsMap.get(purchaseOrderItemDTO.getItemId());
                if (itemEntity == null) {
                    log.warn("Item with ID {} not found in itemsMap, skipping.", purchaseOrderItemDTO.getItemId());
                    continue;
                }

                // MANUAL mapping — do NOT use ModelMapper here.
                // Item entity also has a 'quantity' field (stock), and ModelMapper
                // can silently overwrite PurchaseOrderItem.quantity with that value.
                PurchaseOrderItem purchaseOrderItem = new PurchaseOrderItem();
                purchaseOrderItem.setPurchaseOrder(purchaseOrder);
                purchaseOrderItem.setItem(itemEntity);
                purchaseOrderItem.setQuantity(purchaseOrderItemDTO.getQuantity());
                purchaseOrderItem.setRate(purchaseOrderItemDTO.getRate());
                purchaseOrderItem.setAmount(purchaseOrderItemDTO.getAmount());
                purchaseOrderItem.setUnit(purchaseOrderItemDTO.getUnit());
                purchaseOrderItem.setTaxIncluded(purchaseOrderItemDTO.getTaxIncluded());
                purchaseOrderItem.setDiscountPercent(purchaseOrderItemDTO.getDiscountPercent());
                purchaseOrderItem.setDiscountAmount(purchaseOrderItemDTO.getDiscountAmount());

                purchaseOrderItems.add(purchaseOrderItem);
                log.info("Mapped PO item: {} | order qty={}, inventory stock={}",
                        itemEntity.getName(), purchaseOrderItemDTO.getQuantity(), itemEntity.getQuantity());
            }
        }
        purchaseOrder.setItems(purchaseOrderItems);
        log.debug("Finished mapping DTO to entity. Total items mapped: {}", purchaseOrderItems.size());
        return purchaseOrder;
    }

    /**
     * Maps a PurchaseOrder entity to a PurchaseOrderDTO.
     *
     * @param purchaseOrder The entity to map.
     * @return The mapped PurchaseOrderDTO.
     */
    public PurchaseOrderDTO toDTO(PurchaseOrder purchaseOrder) {
        log.debug("Mapping PurchaseOrder entity with ID {} to DTO", purchaseOrder.getId());
        PurchaseOrderDTO purchaseOrderDTO = modelMapper.map(purchaseOrder, PurchaseOrderDTO.class);
        purchaseOrderDTO
                .setSupplierId(purchaseOrder.getSupplier() != null ? purchaseOrder.getSupplier().getId() : null);
        purchaseOrderDTO.setPartyName(purchaseOrder.getPartyName() != null ? purchaseOrder.getPartyName()
                : purchaseOrder.getSupplier() != null ? purchaseOrder.getSupplier().getName() : null);
        purchaseOrderDTO.setConvertedPurchaseId(purchaseOrder.getConvertedPurchaseId());
        log.debug("Finished mapping entity to DTO");
        return purchaseOrderDTO;
    }

}
