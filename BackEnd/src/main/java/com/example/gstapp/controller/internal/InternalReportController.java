package com.example.gstapp.controller.internal;

import com.example.gstapp.dto.report.ReportUserKycDTO;
import com.example.gstapp.model.Kyc.kyc;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.Kyc.KycRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/internal/reports")
@RequiredArgsConstructor
public class InternalReportController {

    private final UserRepository userRepository;
    private final KycRepository kycRepository;

    @GetMapping("/loan-user-kyc/{loanId}")
    public ResponseEntity<ReportUserKycDTO> getLoanUserKycData(
            @PathVariable("loanId") Long loanId,
            @RequestParam("userId") Long userId) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with ID: " + userId));

        kyc userKyc = kycRepository.findByUserId(userId)
                .orElse(null);

        ReportUserKycDTO.ReportUserKycDTOBuilder dtoBuilder = ReportUserKycDTO.builder()
                .username(user.getUsername())
                .phoneNumber(user.getPhoneNumber());

        if (userKyc != null) {
            dtoBuilder
                    .aadhaarFullName(userKyc.getAadhaarFullName())
                    .bankAccountNumber(userKyc.getBankAccountNumber())
                    .ifscCode(userKyc.getIfscCode());
        }

        return ResponseEntity.ok(dtoBuilder.build());
    }
}
