package com.example.wallet_service.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RetailDataDTO {
    private String username;
    private String phoneNumber;
    private String aadhaarFullName;
    private String bankAccountNumber;
    private String ifscCode;
}
