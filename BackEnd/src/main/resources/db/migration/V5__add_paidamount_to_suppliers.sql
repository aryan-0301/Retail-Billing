-- Add paidAmount column to suppliers table
ALTER TABLE suppliers
    ADD COLUMN paid_amount DECIMAL(15, 2) NOT NULL DEFAULT 0.00;

-- Optional: Add a comment to the column for documentation
COMMENT ON COLUMN suppliers.paid_amount IS 'Total amount paid to the supplier';

ALTER TABLE suppliers
    DROP COLUMN balance;