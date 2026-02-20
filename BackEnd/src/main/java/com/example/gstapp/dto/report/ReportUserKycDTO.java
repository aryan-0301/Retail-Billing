package com.example.gstapp.dto.report;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportUserKycDTO {
    private String username;
    private String phoneNumber;
    private String aadhaarFullName;
    private String bankAccountNumber;
    private String ifscCode;
}
