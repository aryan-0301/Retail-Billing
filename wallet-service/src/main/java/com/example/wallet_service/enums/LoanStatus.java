package com.example.wallet_service.enums;

public enum LoanStatus {
    PENDING,
    ONHOLD,
    APPROVED,
    REJECTED,
    ONGOING,
    ACTIVE,
    COMPLETED,
    completed // Legacy support for lowercase value in DB
}
