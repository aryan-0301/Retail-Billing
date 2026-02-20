package com.example.gstapp.dto.authentication;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminChangePasswordWithOtpRequest {
    private String username;
    private String otp;
    private String newPassword;
}
