package com.example.wallet_service.controller;

import com.example.wallet_service.service.ReportService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;

/**
 * Weekly approved-loans CSV export for Admin Panel.
 * Path matches frontend: GET /api/v1/wallet/reports/weekly/export
 */
@RestController
@RequestMapping("/api/v1/wallet/reports")
@RequiredArgsConstructor
@Slf4j
public class WeeklyReportController {

    private static final DateTimeFormatter ISO_LOCAL_DATE_TIME = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    private final ReportService reportService;
    private final com.example.wallet_service.service.ExportHistoryService exportHistoryService;

    @GetMapping(value = "/weekly/export", produces = "text/csv; charset=UTF-8")
    public ResponseEntity<byte[]> exportWeeklyApprovedLoans(
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate) {

        LocalDateTime start = parseOrDefaultStart(startDate);
        LocalDateTime end = parseOrDefaultEnd(endDate);

        if (start.isAfter(end)) {
            log.warn("Weekly export: start {} after end {}, swapping", start, end);
            LocalDateTime tmp = start;
            start = end;
            end = tmp;
        }

        byte[] csv = reportService.getWeeklyApprovedLoansCsv(start, end);

        // Record the export history automatically
        try {
            exportHistoryService.recordExport(start, end);
        } catch (Exception e) {
            log.error("Failed to record export history", e);
            // Don't fail the export download if history recording fails
        }

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.parseMediaType("text/csv; charset=UTF-8"));
        headers.set(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"weekly_approved_loans.csv\"");

        return ResponseEntity.ok()
                .headers(headers)
                .body(csv);
    }

    private static LocalDateTime parseOrDefaultStart(String startDate) {
        if (startDate != null && !startDate.isBlank()) {
            try {
                return LocalDateTime.parse(startDate.trim(), ISO_LOCAL_DATE_TIME);
            } catch (DateTimeParseException e) {
                log.warn("Invalid startDate '{}', using default", startDate);
            }
        }
        return LocalDateTime.now().minusDays(7).withHour(0).withMinute(0).withSecond(0).withNano(0);
    }

    private static LocalDateTime parseOrDefaultEnd(String endDate) {
        if (endDate != null && !endDate.isBlank()) {
            try {
                return LocalDateTime.parse(endDate.trim(), ISO_LOCAL_DATE_TIME);
            } catch (DateTimeParseException e) {
                log.warn("Invalid endDate '{}', using default", endDate);
            }
        }
        return LocalDateTime.now().withHour(23).withMinute(59).withSecond(59).withNano(999_999_999);
    }
}
