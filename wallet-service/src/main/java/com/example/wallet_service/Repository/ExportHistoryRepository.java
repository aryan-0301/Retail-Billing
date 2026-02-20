package com.example.wallet_service.Repository;

import com.example.wallet_service.model.ExportHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExportHistoryRepository extends JpaRepository<ExportHistory, Long> {

    /**
     * Returns the most recently recorded export entry,
     * so the admin dashboard can show "Last exported at: ..."
     */
    Optional<ExportHistory> findTopByOrderByExportedAtDesc();

    /**
     * Returns all export history records sorted by exportedAt descending (latest
     * first).
     */
    List<ExportHistory> findAllByOrderByExportedAtDesc();
}
