-- Add ONHOLD and DEFAULTED to status check constraint
ALTER TABLE credit_loans DROP CONSTRAINT IF EXISTS credit_loans_status_check;

ALTER TABLE credit_loans
    ADD CONSTRAINT credit_loans_status_check
        CHECK (status IN ('PENDING', 'ONHOLD', 'APPROVED', 'REJECTED', 'ONGOING', 'COMPLETED', 'DEFAULTED'));