package com.example.gstapp.dto.authentication.udaan;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UdaanBalanceResponse {

    private boolean success;

    @JsonProperty("data")
    private DataNode data;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class DataNode {

        @JsonProperty("wallet")
        private BigDecimal wallet;

        @JsonProperty("totalEarnings")
        private BigDecimal totalEarnings;
    }
}

