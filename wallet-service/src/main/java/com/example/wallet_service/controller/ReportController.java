package com.example.wallet_service.controller;

import com.example.wallet_service.dto.CombinedLoanReportDTO;
import com.example.wallet_service.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/wallet/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;

    @GetMapping("/loans/{loanId}")
    public ResponseEntity<CombinedLoanReportDTO> getLoanReport(
            @PathVariable Long loanId,
            @RequestHeader(value = "Authorization", required = true) String token) {

        // Ensure token is present if security is strict, or handle nulls
        if (token == null || token.isEmpty()) {
            // In a real scenario, this might be 401, but the gateway might handle it.
            // We'll pass it along or let it fail downstream if needed.
            // For now, assume it's passed or testing locally without it if allowed?
            // Requirement says "Propagate Authorization header", so we expect it.
        }

        return ResponseEntity.ok(reportService.getLoanReport(loanId, token));
    }
}
