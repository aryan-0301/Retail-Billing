package com.example.wallet_service.Repository;

import com.example.wallet_service.dto.WalletTransactionDTO;
import com.example.wallet_service.model.WalletTransaction;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WalletTransactionRepository
                extends JpaRepository<WalletTransaction, Long> {

        Optional<WalletTransaction> findByTxnId(String txnId);

        @Query("SELECT new com.example.wallet_service.dto.WalletTransactionDTO(wt.id, wt.userId, wt.amount, CAST(wt.type AS string), wt.source, wt.remarks, wt.txnId, wt.source, wt.createdAt, wt.updatedAt) "
                        +
                        "FROM WalletTransaction wt " +
                        "WHERE wt.status = :status ORDER BY wt.createdAt DESC")
        List<WalletTransactionDTO> findByStatus(String status);

        @Query("SELECT new com.example.wallet_service.dto.WalletTransactionDTO(wt.id, wt.userId, wt.amount, CAST(wt.type AS string), wt.source, wt.remarks, wt.txnId, wt.source, wt.createdAt, wt.updatedAt) "
                        +
                        "FROM WalletTransaction wt " +
                        "WHERE wt.status = :status AND wt.userId = :userId ORDER BY wt.createdAt DESC")
        List<WalletTransactionDTO> findByStatusAndUserId(
                        @org.springframework.data.repository.query.Param("status") String status,
                        @org.springframework.data.repository.query.Param("userId") Long userId);
}
