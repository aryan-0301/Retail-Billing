package com.example.gstapp.controller.admin;

import com.example.gstapp.dto.authentication.AdminChangePasswordWithOtpRequest;
import com.example.gstapp.dto.authentication.AdminSendOtpRequest;
import com.example.gstapp.dto.authentication.adminLoginRequest;
import com.example.gstapp.dto.authentication.udaan.UdaanBalanceResponse;
import com.example.gstapp.model.authentication.Admin;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.AdminRepository;
import com.example.gstapp.repository.authentication.UserRepository;
import com.example.gstapp.service.Kyc.KycService;
import com.example.gstapp.service.authentication.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.Random;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
@Slf4j
public class admincontroller {

    private final KycService kycService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;

    private final AdminRepository adminRepository;

    @GetMapping("/admin/fetch-balance/{userId}")
    public ResponseEntity<?> fetchBalanceForUser(@PathVariable Long userId) {

        log.info("Admin fetching balance for userId: {}", userId);

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new RuntimeException("User not found with id: " + userId));

        log.info("Found user: {}", user.getUsername());
        log.info("UdaanUserId: {}", user.getUdaanUserId());
        log.info("UdaanStatus: {}", user.getUdaanRegistrationStatus());

        if (user.getUdaanUserId() == null) {
            return ResponseEntity
                    .badRequest()
                    .body("User is not registered with Udaan yet. User needs to complete KYC first.");
        }

        if (!"COMPLETED".equals(user.getUdaanRegistrationStatus())) {
            return ResponseEntity
                    .badRequest()
                    .body("Udaan registration is not completed. Current status: "
                            + user.getUdaanRegistrationStatus());
        }

        UdaanBalanceResponse earnings = kycService.getEarningsByUserId(user.getUdaanUserId());
        return ResponseEntity.ok(earnings);
    }

    @PostMapping("/admin/login")
    public ResponseEntity<?> adminLogin(@RequestBody adminLoginRequest request) {

        Admin admin = adminRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Invalid username or password"));

        if (!passwordEncoder.matches(request.getPassword(), admin.getPassword())) {
            throw new RuntimeException("Invalid username or password");
        }

        return ResponseEntity.ok(Map.of(
                "message", "Login successful",
                "adminId", admin.getId(),
                "username", admin.getUsername()));
    }

    @PostMapping("/admin/change-password")
    public ResponseEntity<?> changePasswordWithOtp(@RequestBody AdminChangePasswordWithOtpRequest request) {

        Admin admin = adminRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        // Verify OTP
        if (admin.getOtp() == null || !admin.getOtp().equals(request.getOtp())) {
            throw new RuntimeException("Invalid OTP");
        }

        if (admin.getOtpExpiry() == null || admin.getOtpExpiry().isBefore(LocalDateTime.now())) {
            throw new RuntimeException("OTP has expired");
        }

        // Update password
        admin.setPassword(passwordEncoder.encode(request.getNewPassword()));
        admin.setOtp(null);
        admin.setOtpExpiry(null);
        adminRepository.save(admin);

        return ResponseEntity.ok(Map.of(
                "message", "Password changed successfully"));
    }

    @PostMapping("/admin/send-otp")
    public ResponseEntity<?> sendOtpForPasswordChange(@RequestBody AdminSendOtpRequest request) {

        Admin admin = adminRepository.findByUsername(request.getUsername())
                .orElseThrow(() -> new RuntimeException("Admin not found"));

        String otp = String.format("%06d", new Random().nextInt(999999));

        admin.setOtp(otp);
        admin.setOtpExpiry(LocalDateTime.now().plusMinutes(5));
        adminRepository.save(admin);

        try {
            emailService.sendOtpEmail(admin.getEmail(), otp, admin.getUsername());
            log.info("OTP sent successfully to: {}", admin.getEmail());
        } catch (Exception e) {
            log.error("Failed to send OTP email", e);
            throw new RuntimeException("Failed to send OTP. Please try again.");
        }

        return ResponseEntity.ok(Map.of(
                "message", "OTP sent to your registered email",
                "email", maskEmail(admin.getEmail())));
    }

    // Helper method to mask email
    private String maskEmail(String email) {
        String[] parts = email.split("@");
        String username = parts[0];
        if (username.length() <= 3) {
            return "***@" + parts[1];
        }
        String masked = username.substring(0, 2) + "***" + username.substring(username.length() - 1);
        return masked + "@" + parts[1];
    }

    @GetMapping("/admin/debug/hash/{password}")
    public ResponseEntity<String> debugHash(@PathVariable String password) {
        return ResponseEntity.ok(passwordEncoder.encode(password));
    }
}
