-- Migration: Add discount fields to purchase_items and purchase_order_items
-- Version: V6
-- Created: 2026-02-17
-- Description: Add discount_percent and discount_amount to both tables for proper discount tracking

-- ============================================================================
-- 1. Add discount fields to purchase_items
-- ============================================================================
ALTER TABLE purchase_items 
    ADD COLUMN discount_percent NUMERIC(5,2) DEFAULT 0,
    ADD COLUMN discount_amount NUMERIC(12,2) DEFAULT 0;

-- Add check constraints for discount validation
ALTER TABLE purchase_items 
    ADD CONSTRAINT chk_purchase_items_discount_percent CHECK (discount_percent >= 0 AND discount_percent <= 100),
    ADD CONSTRAINT chk_purchase_items_discount_amount CHECK (discount_amount >= 0);

-- Add comment for documentation
COMMENT ON COLUMN purchase_items.discount_percent IS 'Discount percentage (0-100)';
COMMENT ON COLUMN purchase_items.discount_amount IS 'Discount amount in currency';

-- ============================================================================
-- 2. Add discount fields to purchase_order_items
-- ============================================================================
ALTER TABLE purchase_order_items 
    ADD COLUMN discount_percent NUMERIC(5,2) DEFAULT 0,
    ADD COLUMN discount_amount NUMERIC(12,2) DEFAULT 0;

-- Add check constraints for discount validation
ALTER TABLE purchase_order_items 
    ADD CONSTRAINT chk_purchase_order_items_discount_percent CHECK (discount_percent >= 0 AND discount_percent <= 100),
    ADD CONSTRAINT chk_purchase_order_items_discount_amount CHECK (discount_amount >= 0);

-- Add comment for documentation
COMMENT ON COLUMN purchase_order_items.discount_percent IS 'Discount percentage (0-100)';
COMMENT ON COLUMN purchase_order_items.discount_amount IS 'Discount amount in currency';
