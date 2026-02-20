-- Migration: Add item-level details to purchase_items and balance_due to purchases
-- Version: V5
-- Created: 2026-02-17
-- Description: Add quantity, rate, amount to purchase_items table and balance_due to purchases table

-- ============================================================================
-- 1. Add balance_due to purchases table
-- ============================================================================
ALTER TABLE purchases ADD COLUMN balance_due NUMERIC(15,2);

-- Set default value for existing records: balance_due = total_amount (unpaid)
UPDATE purchases SET balance_due = total_amount WHERE balance_due IS NULL;

-- ============================================================================
-- 2. Add item-level details to purchase_items
-- ============================================================================

-- Add id column as primary key
ALTER TABLE purchase_items ADD COLUMN id BIGSERIAL;

-- Add item detail columns
ALTER TABLE purchase_items 
    ADD COLUMN quantity NUMERIC(15,2),
    ADD COLUMN rate NUMERIC(15,2),
    ADD COLUMN amount NUMERIC(15,2);

-- Add primary key constraint
ALTER TABLE purchase_items 
    ADD CONSTRAINT pk_purchase_items PRIMARY KEY (id);

-- Add check constraints for data integrity
ALTER TABLE purchase_items 
    ADD CONSTRAINT chk_purchase_items_quantity CHECK (quantity IS NULL OR quantity >= 0),
    ADD CONSTRAINT chk_purchase_items_rate CHECK (rate IS NULL OR rate >= 0),
    ADD CONSTRAINT chk_purchase_items_amount CHECK (amount IS NULL OR amount >= 0);

-- Create indexes for better query performance
CREATE INDEX idx_purchase_items_id ON purchase_items(id);
CREATE INDEX idx_purchase_items_purchase_id_existing ON purchase_items(purchase_id);
CREATE INDEX idx_purchase_items_item_id_existing ON purchase_items(item_id);
