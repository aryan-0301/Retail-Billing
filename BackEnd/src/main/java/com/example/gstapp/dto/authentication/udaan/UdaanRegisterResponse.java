package com.example.gstapp.dto.authentication.udaan;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Simplified Response from Udaan User Registration API
 * Flat structure - no nested classes
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UdaanRegisterResponse {

    private boolean success;

    private String message;

    private Datanode data;

    @Data
    public static class Datanode {
        private String userId;
        private int treeLevel;
    }

}