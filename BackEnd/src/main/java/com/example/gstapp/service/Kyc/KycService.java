package com.example.gstapp.service.Kyc;

import com.example.gstapp.config.UdaanClient;
import com.example.gstapp.dto.Kyc.*;
import com.example.gstapp.dto.authentication.udaan.UdaanBalanceResponse;
import com.example.gstapp.dto.authentication.udaan.UdaanRegisterRequest;
import com.example.gstapp.dto.authentication.udaan.UdaanRegisterResponse;
import com.example.gstapp.model.Kyc.kyc;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.Kyc.KycRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import feign.FeignException;
import lombok.RequiredArgsConstructor;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Map;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.USER_NOT_FOUND_GENERIC;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class KycService {

    private final KycRepository kycRepo;
    private final QuickKycService quickKyc;
    private final UserRepository userRepository;
    private final UdaanClient udaanClient;

    @Value("${udaan.api.auth.api-key}")
    private String apiKey;

    /**
     * Generate Aadhaar OTP
     * Response from QuickKYC:
     * {
     *   "data": {
     *     "otp_sent": true,
     *     "if_number": true,
     *     "valid_aadhaar": true,
     *     "status": "generate_otp_success"
     *   },
     *   "status": "success",
     *   "status_code": 200,
     *   "message": "OTP Sent.",
     *   "request_id": 10032167    // <-- THIS IS AT ROOT LEVEL, NOT IN DATA!
     * }
     */
    public AadhaarOtpGenerateResponse generateAadhaarOtp(Long userId, String aadhaar) {

        // Check if Aadhaar already used
        if (kycRepo.existsByAadhaarNumber(aadhaar)) {
            throw new RuntimeException("Aadhaar already used");
        }

        // Get or validate KYC record
        kyc kyc = kycRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("KYC not found"));

        // Call QuickKYC API
        Map<String, Object> response = quickKyc.generateAadhaarOtp(aadhaar);

        // Check response status
        String status = (String) response.get("status");
        Integer statusCode = (Integer) response.get("status_code");

        if (!"success".equals(status) || statusCode == null || statusCode != 200) {
            String message = (String) response.get("message");
            log.error("QuickKYC error: {}", message);
            throw new RuntimeException("Failed to generate OTP: " + message);
        }

        // Parse response data
        Map<String, Object> data = (Map<String, Object>) response.get("data");
        if (data == null || data.isEmpty()) {
            throw new RuntimeException("Empty response from QuickKYC");
        }

        Object requestIdObj = response.get("request_id");
        String requestId = null;

        if (requestIdObj != null) {
            requestId = String.valueOf(requestIdObj);
        }

        Boolean otpSent = (Boolean) data.get("otp_sent");
        Boolean ifNumber = (Boolean) data.get("if_number");

        // Validate
        if (requestId == null || Boolean.FALSE.equals(otpSent) || Boolean.FALSE.equals(ifNumber)) {
            log.error("Invalid response - requestId: {}, otpSent: {}, ifNumber: {}",
                    requestId, otpSent, ifNumber);
            throw new RuntimeException("Failed to send OTP. Please verify Aadhaar number.");
        }

        // Save to database
        kyc.setAadhaarNumber(aadhaar);
        kyc.setAadhaarRequestId(requestId);  // Now this will have the correct value!
        kyc.setAadhaarOtpSent(true);
        kyc.setAadhaarOtpExpiresAt(LocalDateTime.now().plusMinutes(3)); // 3 minutes expiry
        kycRepo.save(kyc);

        log.info(" OTP sent successfully for user: {}, request_id: {}", userId, requestId);

        return new AadhaarOtpGenerateResponse(
                requestId,  // Return the request_id so frontend can show it
                true,
                180  // 180 seconds = 3 minutes
        );
    }

    /**
     * Verify Aadhaar OTP
     * Response from QuickKYC:
     * {
     *   "data": {
     *     "client_id": "...",
     *     "full_name": "John Doe",
     *     "aadhaar_number": "123456789012",
     *     "dob": "1990-01-01",
     *     "gender": "M",
     *     "address": {...},
     *     "zip": "400001",
     *     "care_of": "S/O: Father Name"
     *   },
     *   "status": "success",
     *   "status_code": 200
     * }
     */
    public AadhaarOtpVerifyResponse verifyAadhaarOtp(Long userId, String otp) {

        kyc kyc = kycRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("KYC not found"));

        if (kyc.getAadhaarRequestId() == null) {
            throw new RuntimeException("Please generate OTP first");
        }

        // Check if OTP expired
        if (kyc.getAadhaarOtpExpiresAt() != null &&
                LocalDateTime.now().isAfter(kyc.getAadhaarOtpExpiresAt())) {
            throw new RuntimeException("OTP expired. Please generate new OTP");
        }

        // Call QuickKYC API
        Map<String, Object> response = quickKyc.verifyAadhaarOtp(
                kyc.getAadhaarRequestId(),
                otp
        );

        // Check response status
        String status = (String) response.get("status");
        Integer statusCode = (Integer) response.get("status_code");

        if (!"success".equals(status) || statusCode == null || statusCode != 200) {
            String message = (String) response.get("message");
            log.error("QuickKYC OTP verification failed: {}", message);
            throw new RuntimeException("OTP verification failed: " + message);
        }

        // Parse data
        Map<String, Object> data = (Map<String, Object>) response.get("data");
        if (data == null || data.get("full_name") == null) {
            throw new RuntimeException("Invalid OTP or verification failed");
        }

        // Extract address
        Object addressObj = data.get("address");
        String addressStr = addressObj != null ? addressObj.toString() : null;

        // Save verification data
        kyc.setAadhaarVerified(true);
        kyc.setAadhaarFullName((String) data.get("full_name"));

        String dobStr = (String) data.get("dob");
        if (dobStr != null) {
            kyc.setAadhaarDob(LocalDate.parse(dobStr));
        }

        kyc.setAadhaarGender((String) data.get("gender"));
        kyc.setAadhaarZip((String) data.get("zip"));
        kyc.setAadhaarCareOf((String) data.get("care_of"));
        kyc.setAadhaarAddress(addressStr);

        // Optional fields
        if (data.get("share_code") != null) {
            kyc.setAadhaarShareCode((String) data.get("share_code"));
        }
        if (data.get("profile_image") != null) {
            kyc.setAadhaarProfileImageB64((String) data.get("profile_image"));
        }

        kyc.setAadhaarVerificationResponse(response.toString());
        kyc.setAadhaarOtpSent(false);
        kyc.setAadhaarOtpExpiresAt(null);

        kycRepo.save(kyc);

        log.info("Aadhaar verified successfully for user: {}", userId);

        return new AadhaarOtpVerifyResponse(
                true,
                (String) data.get("full_name"),
                dobStr != null ? LocalDate.parse(dobStr) : null,
                (String) data.get("gender"),
                (String) data.get("zip")
        );
    }

    /**
     * Verify Bank Account
     */
    public BankVerificationResponse verifyBank(Long userId, String acc, String ifsc) {

        kyc kyc = kycRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("KYC not found"));

        // Call QuickKYC
        Map<String, Object> response = quickKyc.verifyBank(acc, ifsc);

        // Check response status
        String status = (String) response.get("status");
        Integer statusCode = (Integer) response.get("status_code");

        if (!"success".equals(status) || statusCode == null || statusCode != 200) {
            String message = (String) response.get("message");
            log.error("QuickKYC bank verification failed: {}", message);
            throw new RuntimeException("Bank verification failed: " + message);
        }

        Map<String, Object> data = (Map<String, Object>) response.get("data");
        if (data == null) {
            throw new RuntimeException("Empty response from QuickKYC");
        }

        // Save to database
        kyc.setBankAccountNumber(acc);
        kyc.setIfscCode(ifsc);
        kyc.setBankVerified(true);
        kyc.setBankFullName((String) data.get("full_name"));
        kyc.setBankAccountExists((Boolean) data.get("account_exists"));

        if (data.get("amount_deposited") != null) {
            kyc.setBankAmountDeposited(((Number) data.get("amount_deposited")).doubleValue());
        }

        kyc.setBankVerificationResponse(response.toString());
        kycRepo.save(kyc);

        log.info(" Bank verified successfully for user: {}", userId);

        return new BankVerificationResponse(
                "Bank account verified successfully",
                true,
                new BankVerificationResponse.BankData(
                        (Boolean) data.get("account_exists"),
                        (String) data.get("full_name"),
                        data.get("amount_deposited") != null
                                ? ((Number) data.get("amount_deposited")).intValue()
                                : null
                )
        );
    }

    /**
     * Final KYC Submission
     */
//    public FinalKycSubmitResponse submitFinal(Long userId) {
//        kyc kyc = kycRepo.findByUserId(userId)
//                .orElseThrow(() -> new RuntimeException("KYC not found"));
//
//        if (!kyc.isAadhaarVerified() || !kyc.isBankVerified()) {
//            throw new RuntimeException("Complete all verifications first");
//        }
//
//        User user = userRepository.findById(userId)
//                .orElseThrow(() -> new UsernameNotFoundException(USER_NOT_FOUND_GENERIC));
//
//        // Check if already completed
//        if ("COMPLETED".equals(user.getUdaanRegistrationStatus())) {
//            log.info("Udaan registration already completed for user: {}", userId);
//
//            // Just in case it wasn't marked verified locally
//            if (!kyc.isVerified()) {
//                kyc.setVerified(true);
//                kyc.setVerificationStatus("VERIFIED");
//                kyc.setVerifiedAt(LocalDateTime.now());
//                kycRepo.save(kyc);
//            }
//
//            return new FinalKycSubmitResponse(
//                    kyc.getId(),
//                    true,
//                    "VERIFIED",
//                    kyc.getVerifiedAt()
//            );
//        }
//
//        UdaanRegisterRequest registerRequest = UdaanRegisterRequest.builder()
//                .name(user.getUsername())
//                .email(user.getEmail())
//                .projectCode("RETAIL")
//                .externalUserId(String.valueOf(userId))
//                .phone_number(user.getPhoneNumber())
//                .build();
//
//        try {
//            log.info("Initiating Udaan registration for user: {}", userId);
//            UdaanRegisterResponse udaanResponse = udaanClient.register(apiKey, registerRequest);
//
//            if (udaanResponse.isSuccess()) {
//                user.setUdaanUserId(udaanResponse.getData().getUserId());
//                user.setUdaanRegistrationStatus("COMPLETED");
//                userRepository.save(user);
//
//                // NOW mark KYC as fully verified
//                kyc.setVerified(true);
//                kyc.setVerificationStatus("VERIFIED");
//                kyc.setVerifiedAt(LocalDateTime.now());
//                kycRepo.save(kyc);
//
//                log.info("User Registered Successfully To Udaan and KYC marked VERIFIED");
//            } else {
//                user.setUdaanRegistrationStatus("FAILED");
//                userRepository.save(user);
//
//                log.error("Udaan Registration failed: {}", udaanResponse.getMessage());
//                // KYC remains NOT verified locally (verified=false)
//            }
//
//        } catch (FeignException e) {
//            log.error("Udaan registration API call failed: Status={}, Body={}",
//                    e.status(), e.contentUTF8());
//
//            user.setUdaanRegistrationStatus("FAILED");
//            userRepository.save(user);
//        }
//
//        return new FinalKycSubmitResponse(
//                kyc.getId(),
//                kyc.isVerified(),
//                kyc.isVerified() ? "VERIFIED" : "UDAAN_FAILED",
//                kyc.getVerifiedAt()
//        );
//    }


    public FinalKycSubmitResponse submitFinal(Long userId) {
        kyc kyc = kycRepo.findByUserId(userId)
                .orElseThrow(() -> new RuntimeException("KYC not found"));

        if (!kyc.isAadhaarVerified() || !kyc.isBankVerified()) {
            throw new RuntimeException("Complete all verifications first");
        }

        kyc.setVerified(true);
        kyc.setVerificationStatus("VERIFIED");
        kyc.setVerifiedAt(LocalDateTime.now());
        kycRepo.save(kyc);

        log.info("KYC marked as VERIFIED for user: {}", userId);

        return new FinalKycSubmitResponse(
                kyc.getId(),
                true,
                "VERIFIED",
                kyc.getVerifiedAt()
        );
    }

    public UdaanBalanceResponse getEarningsByPhoneNumber(String udaanUserId) {

        if (udaanUserId == null || udaanUserId.isEmpty()) {
            throw new RuntimeException("Phone number is missing");
        }

        try {
            log.info("Fetching Udaan earnings for phone: {}", udaanUserId);

            UdaanBalanceResponse response = udaanClient.getEarnings(apiKey, udaanUserId);

            if (response.isSuccess()) {
                log.info("Successfully fetched earnings for phone: {}", udaanUserId);
            } else {
                log.warn("Failed to fetch earnings for phone: {}", udaanUserId);
            }

            return response;

        } catch (FeignException e) {
            log.error("Udaan earnings API call failed: Status={}, Body={}",
                    e.status(), e.contentUTF8());
            throw new RuntimeException("Failed to fetch earnings from Udaan: " + e.getMessage());
        }
    }

    public UdaanBalanceResponse getEarningsByUserId(String udaanUserId) {

        if (udaanUserId == null || udaanUserId.isEmpty()) {
            throw new RuntimeException("User is not registered with Udaan yet");
        }

        try {
            log.info("Fetching Udaan earnings for udaanUserId: {}", udaanUserId);

            UdaanBalanceResponse response = udaanClient.getEarnings(apiKey, udaanUserId);

            if (response.isSuccess()) {
                log.info("Successfully fetched earnings for udaanUserId: {}", udaanUserId);
            } else {
                log.warn("Failed to fetch earnings for udaanUserId: {}", udaanUserId);
            }

            return response;

        } catch (FeignException e) {
            log.error("Udaan earnings API call failed: Status={}, Body={}",
                    e.status(), e.contentUTF8());
            throw new RuntimeException("Failed to fetch earnings from Udaan: " + e.getMessage());
        }
    }
    }
