package com.example.gstapp.controller.Kyc;

import com.example.gstapp.dto.Kyc.*;
import com.example.gstapp.dto.authentication.udaan.UdaanBalanceResponse;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.service.Kyc.KycService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/kyc")
@RequiredArgsConstructor
@Slf4j
public class KycController {

    private final KycService kycService;
    private final UserRepository userRepository;

    @PostMapping("/aadhaar/otp")
    public ResponseEntity<AadhaarOtpGenerateResponse> generateOtp(
            @RequestBody AadhaarOtpRequest req) {

        User user = getCurrentUser();
        AadhaarOtpGenerateResponse response = kycService.generateAadhaarOtp(user.getId(), req.getAadhaarNumber());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/aadhaar/verify")
    public ResponseEntity<AadhaarOtpVerifyResponse> verifyOtp(
            @RequestBody AadhaarOtpVerifyRequest req) {

        User user = getCurrentUser();
        AadhaarOtpVerifyResponse response = kycService.verifyAadhaarOtp(user.getId(), req.getOtp());
        return ResponseEntity.ok(response);
    }

    @PostMapping("/bank/verify")
    public ResponseEntity<BankVerificationResponse> verifyBank(
            @RequestBody BankVerifyRequest req) {

        User user = getCurrentUser();
        BankVerificationResponse response = kycService.verifyBank(
                user.getId(),
                req.getBankAccountNumber(),
                req.getIfscCode()
        );
        return ResponseEntity.ok(response);
    }

    @PostMapping("/submit")
    public ResponseEntity<FinalKycSubmitResponse> submitKyc() {

        User user = getCurrentUser();
        FinalKycSubmitResponse response = kycService.submitFinal(user.getId());
        return ResponseEntity.ok(response);
    }

    /**
     * Helper method to get current authenticated user
     */
    private User getCurrentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        if (authentication == null || !authentication.isAuthenticated()) {
            throw new RuntimeException("User not authenticated");
        }

        Object principal = authentication.getPrincipal();

        // If principal is UserDetails, get username and fetch User
        if (principal instanceof UserDetails) {
            String username = ((UserDetails) principal).getUsername();
            return userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found: " + username));
        }

        // If principal is already User entity
        if (principal instanceof User) {
            return (User) principal;
        }

        // Fallback: try to get username as string
        String username = principal.toString();
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new RuntimeException("User not found: " + username));
    }


}