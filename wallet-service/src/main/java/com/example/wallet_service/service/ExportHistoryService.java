package com.example.wallet_service.service;

import com.example.wallet_service.Repository.ExportHistoryRepository;
import com.example.wallet_service.dto.ExportHistoryDTO;
import com.example.wallet_service.model.ExportHistory;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ExportHistoryService {

    private final ExportHistoryRepository exportHistoryRepository;

    /**
     * Records a new export event after the admin has downloaded the CSV.
     * Called by the frontend with the fromDate and toDate that were used for the
     * export.
     */
    @Transactional
    public ExportHistoryDTO recordExport(LocalDateTime fromDate, LocalDateTime toDate) {
        log.info("Recording export history: fromDate={}, toDate={}", fromDate, toDate);

        ExportHistory record = ExportHistory.builder()
                .fromDate(fromDate)
                .toDate(toDate)
                .exportedAt(LocalDateTime.now())
                .build();

        ExportHistory saved = exportHistoryRepository.save(record);
        log.info("Export history saved with id={}, exportedAt={}", saved.getId(), saved.getExportedAt());
        return mapToDTO(saved);
    }

    /**
     * Returns the most recent export record so the admin dashboard can show
     * "Last exported at: <exportedAt>" and suggest starting the next export from
     * that date.
     */
    @Transactional(readOnly = true)
    public Optional<ExportHistoryDTO> getLastExport() {
        return exportHistoryRepository.findTopByOrderByExportedAtDesc().map(this::mapToDTO);
    }

    /**
     * Returns all export history records sorted by exportedAt descending (latest
     * first).
     */
    @Transactional(readOnly = true)
    public List<ExportHistoryDTO> getAllExportHistory() {
        return exportHistoryRepository.findAllByOrderByExportedAtDesc()
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    private ExportHistoryDTO mapToDTO(ExportHistory record) {
        return ExportHistoryDTO.builder()
                .id(record.getId())
                .fromDate(record.getFromDate())
                .toDate(record.getToDate())
                .exportedAt(record.getExportedAt())
                .build();
    }
}
