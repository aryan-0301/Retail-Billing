package com.example.gstapp.dto.authentication.udaan;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Request body for Udaan User Registration
 * Maps to Udaan's MongoDB User schema
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UdaanRegisterRequest {

    @JsonProperty("name")
    private String name;

    @JsonProperty("email")
    private String email;

    @JsonProperty("phone_number")
    private String phone_number;

    @JsonProperty("projectCode")
    private String projectCode;

    @JsonProperty("externalUserId")
    private String externalUserId;

}