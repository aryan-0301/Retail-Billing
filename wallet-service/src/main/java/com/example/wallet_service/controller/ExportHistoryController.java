package com.example.wallet_service.controller;

import com.example.wallet_service.dto.ExportHistoryDTO;
import com.example.wallet_service.dto.ExportHistoryRequest;
import com.example.wallet_service.service.ExportHistoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/wallet/export-history")
@RequiredArgsConstructor
@Slf4j
public class ExportHistoryController {

    private final ExportHistoryService exportHistoryService;

    /**
     * Called by the frontend AFTER the admin successfully downloads the CSV export.
     * Records the date range that was exported so we can track what has already
     * been exported.
     *
     * POST /api/v1/wallet/export-history
     * Body: { "fromDate": "2025-01-01T00:00:00", "toDate": "2025-01-31T23:59:59" }
     */
    @PostMapping
    public ResponseEntity<ExportHistoryDTO> recordExport(
            @Valid @RequestBody ExportHistoryRequest request) {

        log.info("Admin export recorded: from={} to={}", request.getFromDate(), request.getToDate());
        ExportHistoryDTO saved = exportHistoryService.recordExport(request.getFromDate(), request.getToDate());
        return ResponseEntity.ok(saved);
    }

    /**
     * Returns the most recent export record.
     * The admin dashboard uses this to show "Last exported at: <date>"
     * and to suggest the next export should start from the last to_date.
     *
     * GET /api/v1/wallet/export-history/last
     */
    @GetMapping("/last")
    public ResponseEntity<ExportHistoryDTO> getLastExport() {
        return exportHistoryService.getLastExport()
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.noContent().build());
    }

    /**
     * Returns the full export history list.
     *
     * GET /api/v1/wallet/export-history/all
     */
    @GetMapping("/all")
    public ResponseEntity<List<ExportHistoryDTO>> getAllHistory() {
        return ResponseEntity.ok(exportHistoryService.getAllExportHistory());
    }
}
