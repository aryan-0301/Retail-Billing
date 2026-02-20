package com.example.gstapp.service.transaction;

import com.example.gstapp.dto.inventory.ItemResponseDTO;
import com.example.gstapp.dto.transaction.*;
import com.example.gstapp.dto.customer.SupplierResponseDTO;

import com.example.gstapp.model.customer.Customer;
import com.example.gstapp.model.customer.Supplier;
import com.example.gstapp.model.inventory.Inventory;
import com.example.gstapp.model.inventory.Item;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.model.purchase.Purchase;
import com.example.gstapp.model.purchase.PurchaseItem;
import com.example.gstapp.repository.customer.CustomerRepository;
import com.example.gstapp.repository.customer.SupplierRepository;
import com.example.gstapp.repository.inventory.InventoryRepository;
import com.example.gstapp.repository.inventory.ItemRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.repository.transaction.PurchaseRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PurchaseService {

    private final PurchaseRepository purchaseRepository;
    private final CustomerRepository customerRepository;
    private final ItemRepository itemRepository;
    private final UserRepository userRepository;
    private final SupplierRepository supplierRepository;
    private final InventoryRepository inventoryRepository;

    // @Transactional
    // public PurchaseResponseDTO createPurchase(PurchaseDTO dto) {
    // String username =
    // SecurityContextHolder.getContext().getAuthentication().getName();
    // User user = userRepository.findByUsername(username)
    // .orElseThrow(() -> new RuntimeException("User not found"));
    //
    // if (dto.getSupplier() == null || dto.getSupplier().getName() == null ||
    // dto.getSupplier().getName().trim().isEmpty()) {
    // throw new RuntimeException("supplier name is required");
    // }
    //
    // if (purchaseRepository.existsByBillNoAndUserId(dto.getBillNo(),
    // user.getId())) {
    // throw new RuntimeException("Bill number already exists");
    // }
    // Supplier supplier = findOrCreateSupplier(dto.getSupplier(), user);
    // List<Item> purchaseItems = new ArrayList<>();
    // BigDecimal calculatedTotal = BigDecimal.ZERO;
    //
    // if (dto.getItems() != null && !dto.getItems().isEmpty()) {
    // for (ItemInfoDTO itemDTO : dto.getItems()) {
    // Item item = findOrCreateItem(itemDTO, user);
    // item.setQuantity(itemDTO.getQuantity() != null ? itemDTO.getQuantity() : 1);
    // item.setPurchasePrice(itemDTO.getPurchasePrice() != null ?
    // itemDTO.getPurchasePrice() : BigDecimal.ZERO);
    // item.setTaxRate(itemDTO.getTaxRate() != null ? itemDTO.getTaxRate() :
    // BigDecimal.ZERO);
    // item = itemRepository.save(item);
    //
    // purchaseItems.add(item);
    // BigDecimal itemTotal = item.getFinalPrice() != null ? item.getFinalPrice() :
    // BigDecimal.ZERO;
    // calculatedTotal = calculatedTotal.add(itemTotal);
    // }
    // }
    //
    // Purchase purchase = Purchase.builder()
    // .billNo(dto.getBillNo())
    // .purchaseDate(dto.getPurchaseDate() != null ? dto.getPurchaseDate() :
    // LocalDate.now())
    // .supplier(supplier)
    // .user(user)
    // .items(purchaseItems)
    // .totalAmount(calculatedTotal)
    // .build();
    // Purchase savedPurchase = purchaseRepository.save(purchase);
    //// updateSupplierBalance(supplier, calculatedTotal);
    // return convertToResponseDTO(savedPurchase);
    // }
    @Transactional
    public PurchaseResponseDTO createPurchase(PurchaseDTO dto) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (dto.getSupplier() == null || dto.getSupplier().getName() == null
                || dto.getSupplier().getName().trim().isEmpty()) {
            throw new RuntimeException("supplier name is required");
        }

        if (purchaseRepository.existsByBillNoAndUserId(dto.getBillNo(), user.getId())) {
            throw new RuntimeException("Bill number already exists");
        }

        Supplier supplier = findOrCreateSupplier(dto.getSupplier(), user);
        List<PurchaseItem> purchaseItems = new ArrayList<>();
        BigDecimal calculatedTotal = BigDecimal.ZERO;

        if (dto.getItems() != null && !dto.getItems().isEmpty()) {
            for (ItemInfoDTO itemDTO : dto.getItems()) {
                Item item = findOrCreateItem(itemDTO, user);
                int purchasedQty = itemDTO.getQuantity() != null ? itemDTO.getQuantity() : 1;

                // Add purchased quantity to Item's existing quantity (Additive update)
                int currentItemQty = item.getQuantity() != null ? item.getQuantity() : 0;
                item.setQuantity(currentItemQty + purchasedQty);

                item.setPurchasePrice(
                        itemDTO.getPurchasePrice() != null ? itemDTO.getPurchasePrice() : BigDecimal.ZERO);
                item.setTaxRate(itemDTO.getTaxRate() != null ? itemDTO.getTaxRate() : BigDecimal.ZERO);
                item = itemRepository.save(item);

                // Update inventory stock: add purchased quantity to currentStock
                updateInventoryStock(item, purchasedQty, user);

                // Calculate the item total for THIS PURCHASE ONLY (purchased quantity)
                // NOT the entire item quantity in inventory
                BigDecimal itemPurchasePrice = itemDTO.getPurchasePrice() != null
                        ? itemDTO.getPurchasePrice()
                        : (item.getPurchasePrice() != null ? item.getPurchasePrice() : BigDecimal.ZERO);
                BigDecimal itemTaxRate = itemDTO.getTaxRate() != null
                        ? itemDTO.getTaxRate()
                        : (item.getTaxRate() != null ? item.getTaxRate() : BigDecimal.ZERO);

                // Create PurchaseItem
                PurchaseItem purchaseItem = PurchaseItem.builder()
                        .item(item)
                        // .purchase(purchase) // will be set when adding to list or saving if not using
                        // cascade
                        .quantity(new BigDecimal(purchasedQty))
                        .rate(itemPurchasePrice)
                        .discountPercent(itemDTO.getDiscountPercent()) // assuming DTO has this
                        .discountAmount(itemDTO.getDiscountAmount()) // assuming DTO has this
                        .build();

                purchaseItem.calculateAmount(); // Calculates amount based on rate, qty, discount

                calculatedTotal = calculatedTotal.add(purchaseItem.getAmount());
                purchaseItems.add(purchaseItem);
            }
        }

        Purchase purchase = Purchase.builder()
                .billNo(dto.getBillNo())
                .purchaseDate(dto.getPurchaseDate() != null ? dto.getPurchaseDate() : LocalDate.now())
                .supplier(supplier)
                .user(user)
                .totalAmount(calculatedTotal)
                .build();

        // Link items to purchase
        for (PurchaseItem pi : purchaseItems) {
            pi.setPurchase(purchase);
        }
        purchase.setPurchaseItems(purchaseItems);

        Purchase savedPurchase = purchaseRepository.save(purchase);

        // Update supplier balances based on paid amount from UI
        updateSupplierBalanceOnPurchase(supplier, calculatedTotal, dto.getPaidAmount());

        return convertToResponseDTO(savedPurchase);
    }

    /**
     * Updates supplier's paidAmount and openingBalance when a purchase is created
     * 
     * @param supplier    The supplier entity
     * @param totalAmount Total purchase amount (e.g., 150)
     * @param paidAmount  Amount paid during purchase creation (e.g., 100)
     */
    private void updateSupplierBalanceOnPurchase(Supplier supplier, BigDecimal totalAmount, BigDecimal paidAmount) {
        if (totalAmount == null)
            return;

        BigDecimal actualPaid = paidAmount != null ? paidAmount : BigDecimal.ZERO;

        // Update paid amount: add the paid amount
        BigDecimal currentPaid = supplier.getPaidAmount() != null ? supplier.getPaidAmount() : BigDecimal.ZERO;
        supplier.setPaidAmount(currentPaid.add(actualPaid));

        // Update opening balance: Total - Paid = Balance Due
        BigDecimal currentBalance = supplier.getOpeningBalance() != null ? supplier.getOpeningBalance()
                : BigDecimal.ZERO;
        BigDecimal balanceDue = totalAmount.subtract(actualPaid);
        supplier.setOpeningBalance(currentBalance.add(balanceDue));

        supplierRepository.save(supplier);

        log.info("Updated Supplier - Total: {}, Paid: {}, Balance Due: {}",
                totalAmount, supplier.getPaidAmount(), supplier.getOpeningBalance());
    }

    /**
     * Increment Inventory.currentStock by the purchased quantity.
     * If no inventory record exists for this item+user, one is created.
     */
    private void updateInventoryStock(Item item, int purchasedQuantity, User user) {
        log.info("🔍 Updating inventory for itemId={}, qty={}, userId={}",
                item.getId(), purchasedQuantity, user.getId());

        // Use userId instead of User object for more reliable querying
        Optional<Inventory> inventoryOpt = inventoryRepository.findByItemIdAndUser_Id(
                item.getId(), user.getId());

        if (inventoryOpt.isPresent()) {
            Inventory inventory = inventoryOpt.get();
            int currentStock = inventory.getCurrentStock() != null ? inventory.getCurrentStock() : 0;
            int newStock = currentStock + purchasedQuantity;

            inventory.setCurrentStock(newStock);
            inventory.setLastUpdated(new java.util.Date());
            inventoryRepository.save(inventory);

            log.info("✅ Purchase: Added {} units to item '{}': inventory {} -> {}, item.quantity={}",
                    purchasedQuantity, item.getName(), currentStock, newStock, item.getQuantity());
        } else {
            // Create a new inventory record if none exists
            Inventory newInventory = new Inventory();
            newInventory.setItem(item);
            newInventory.setUser(user);
            newInventory.setOpeningStock(0);
            newInventory.setCurrentStock(purchasedQuantity);
            newInventory.setAsOfDate(java.time.LocalDate.now());
            newInventory.setIsActive(true);
            inventoryRepository.save(newInventory);

            log.info("✅ Created new inventory for itemId={} with stock={}",
                    item.getId(), purchasedQuantity);
        }
    }

    private Supplier findOrCreateSupplier(SupplierInfoDTO dto, User user) {
        if (dto.getId() != null) {
            log.info("Customer id :{}", dto.getId());
            return supplierRepository.findById(dto.getId())
                    .orElseThrow(() -> new RuntimeException("Customer not found"));
        } else {
            if (dto.getPhone() != null && !dto.getPhone().trim().isEmpty()) {
                return supplierRepository.findByPhoneAndUserId(dto.getPhone().trim(), user.getId())
                        .orElseGet(() -> createNewCustomer(dto, user));
            } else {
                return createNewCustomer(dto, user);
            }
        }
    }

    private Supplier createNewCustomer(SupplierInfoDTO dto, User user) {
        Supplier newCustomer = Supplier.builder()
                .name(dto.getName() != null ? dto.getName().trim() : "Unnamed Supplier")
                .phone(dto.getPhone() != null ? dto.getPhone().trim() : "")
                .address(dto.getAddress())
                .email(dto.getEmail())
                .gstin(dto.getGstin())
                .user(user)
                .build();
        return supplierRepository.save(newCustomer);
    }

    private Item findOrCreateItem(ItemInfoDTO dto, User user) {
        if (dto.getId() != null) {
            Item existingItem = itemRepository.findById(dto.getId())
                    .orElseThrow(() -> new RuntimeException("Item not found with id: " + dto.getId()));
            // Quantity update handled in createPurchase to ensure it's additive
            if (dto.getPurchasePrice() != null) {
                existingItem.setPurchasePrice(dto.getPurchasePrice());
            }
            if (dto.getPrimaryUnit() != null) {
                existingItem.setPrimaryUnit(dto.getPrimaryUnit());
            }
            if (dto.getTaxRate() != null) {
                existingItem.setTaxRate(dto.getTaxRate());
            }
            if (dto.getHsnSacCode() != null) {
                existingItem.setHsnSacCode(dto.getHsnSacCode());
            }

            return existingItem;
        } else {
            Item newItem = new Item();
            newItem.setUser(user);
            newItem.setName(dto.getName() != null ? dto.getName().trim() : "Unnamed Item");
            newItem.setCode(dto.getCode());
            newItem.setQuantity(dto.getQuantity() != null ? dto.getQuantity() : 1);
            newItem.setPrimaryUnit(dto.getPrimaryUnit() != null ? dto.getPrimaryUnit() : "Unit");
            newItem.setPurchasePrice(dto.getPurchasePrice() != null ? dto.getPurchasePrice() : BigDecimal.ZERO);
            newItem.setSalePrice(dto.getSalePrice() != null ? dto.getSalePrice() : dto.getPurchasePrice());
            newItem.setSalePriceMode(dto.getSalePriceMode() != null ? dto.getSalePriceMode() : "WITHOUT_TAX");
            newItem.setTaxRate(dto.getTaxRate() != null ? dto.getTaxRate() : BigDecimal.ZERO);
            newItem.setTaxType(dto.getTaxType());
            newItem.setHsnSacCode(dto.getHsnSacCode());
            return itemRepository.save(newItem);
        }
    }

    @Transactional(readOnly = true)
    public List<PurchaseResponseDTO> getAllPurchases() {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        return purchaseRepository.findAllByUserIdSorted(user.getId()).stream()
                .map(this::convertToResponseDTO)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public PurchaseResponseDTO getPurchaseById(Long id) {
        Purchase purchase = purchaseRepository.findByIdWithRelations(id)
                .orElseThrow(() -> new RuntimeException("Purchase not found"));
        return convertToResponseDTO(purchase);
    }

    @Transactional
    public void deletePurchase(Long id) {
        Purchase purchase = purchaseRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Purchase not found"));

        // Note: Stock restoration on purchase deletion is currently limited
        // because the Purchase model lacks line-item specific quantities.
        // It only links to the master Item entity.

        purchaseRepository.delete(purchase);
    }

    public List<CustomerResponseDTO> searchCustomers(String query) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Customer> customers;
        if (query == null || query.trim().isEmpty()) {
            customers = customerRepository.findByUserId(user.getId());
        } else {
            customers = customerRepository.findByUserIdAndNameContainingIgnoreCase(user.getId(), query);
        }

        return customers.stream()
                .map(customer -> CustomerResponseDTO.builder()
                        .id(customer.getId())
                        .name(customer.getName())
                        .phone(customer.getPhone())
                        .email(customer.getEmail())
                        .build())
                .collect(Collectors.toList());
    }

    public List<ItemResponseDTO> searchItems(String query) {
        String username = SecurityContextHolder.getContext().getAuthentication().getName();
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found"));

        List<Item> items;
        if (query == null || query.trim().isEmpty()) {
            items = itemRepository.findByUserId(user.getId());
        } else {
            items = itemRepository.findByUserIdAndNameContainingIgnoreCase(user.getId(), query);
        }

        return items.stream()
                .map(ItemResponseDTO::new)
                .collect(Collectors.toList());
    }

    private PurchaseResponseDTO convertToResponseDTO(Purchase purchase) {
        SupplierResponseDTO supplierDTO = SupplierResponseDTO.builder()
                .id(purchase.getSupplier().getId())
                .name(purchase.getSupplier().getName())
                .phone(purchase.getSupplier().getPhone())
                .email(purchase.getSupplier().getEmail())
                .build();

        List<PurchaseItemResponseDTO> itemDTOs = purchase.getPurchaseItems().stream()
                .map(pi -> PurchaseItemResponseDTO.builder()
                        .id(pi.getId())
                        .itemId(pi.getItem().getId())
                        .name(pi.getItem().getName())
                        .code(pi.getItem().getCode())
                        .quantity(pi.getQuantity())
                        .purchasePrice(pi.getRate())
                        .amount(pi.getAmount())
                        .discountPercent(pi.getDiscountPercent())
                        .discountAmount(pi.getDiscountAmount())
                        .primaryUnit(pi.getItem().getPrimaryUnit())
                        .taxRate(pi.getItem().getTaxRate())
                        .hsnSacCode(pi.getItem().getHsnSacCode())
                        .build())
                .collect(Collectors.toList());

        return PurchaseResponseDTO.builder()
                .id(purchase.getId())
                .billNo(purchase.getBillNo())
                .purchaseDate(purchase.getPurchaseDate())
                .supplier(supplierDTO)

                .items(itemDTOs)
                .totalAmount(purchase.getTotalAmount())
                .build();
    }

    // private void updateSupplierBalance(Supplier supplier, BigDecimal amount) {
    // if (amount == null) return;
    //
    // BigDecimal current = supplier.getBalance() == null
    // ? BigDecimal.ZERO
    // : supplier.getBalance();
    //
    // supplier.setBalance(current.add(amount));
    // supplierRepository.save(supplier);
    // }

}