-- V11: Create export_history table to track admin export actions
CREATE TABLE export_history (
    id          BIGSERIAL PRIMARY KEY,
    from_date   TIMESTAMP NOT NULL,
    to_date     TIMESTAMP NOT NULL,
    exported_at TIMESTAMP NOT NULL DEFAULT NOW()
);
