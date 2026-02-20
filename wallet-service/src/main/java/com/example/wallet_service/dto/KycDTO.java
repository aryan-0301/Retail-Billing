package com.example.wallet_service.dto;

import lombok.Data;
import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class KycDTO {
    private String aadhaarFullName;
    private String bankAccountNumber;
    private String ifscCode;

}
