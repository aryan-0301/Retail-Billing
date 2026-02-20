package com.example.wallet_service.dto;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ExportHistoryRequest {

    @NotNull(message = "fromDate is required")
    private LocalDateTime fromDate;

    @NotNull(message = "toDate is required")
    private LocalDateTime toDate;
}
