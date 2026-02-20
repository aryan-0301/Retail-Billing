package com.example.gstapp.controller.authentication;

import com.example.gstapp.dto.authentication.AuthRequestDTO;
import com.example.gstapp.dto.authentication.AuthResponseDTO;
import com.example.gstapp.dto.authentication.RegisterRequestDTO;
import com.example.gstapp.dto.authentication.UpdateResponseDto;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.service.authentication.AuthService;
import com.example.gstapp.service.authentication.SecurityService;
import io.swagger.v3.oas.annotations.Operation;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/v1/auth")
public class AuthController {

    private final AuthService authService;
    private final SecurityService securityService;

    // http://localhost:8080/api/v1/auth/register
    @PostMapping("/register")
    @Operation(summary = "Registration Api", description = "API for user registration")
    public ResponseEntity<String> register(@RequestBody @Valid RegisterRequestDTO request) {
        log.info("POST /api/v1/auth/register - Registering new user: {}", request.getUsername());
        authService.register(request);
        log.info("User registered successfully: {}", request.getUsername());
        return new ResponseEntity<>("User registered successfully", HttpStatus.CREATED);
    }

    // http://localhost:8080/api/v1/auth/login
    @PostMapping("/login")
    @Operation(summary = "Login API", description = "API for user login , returns info with token")
    public ResponseEntity<Map<String, String>> login(@RequestBody @Valid AuthRequestDTO request) {
        log.info("POST /api/v1/auth/login - Login attempt for user: {}", request.getUsername());
        Map<String, String> response = authService.authenticate(request);
        log.info("User authenticated successfully : {}", request.getUsername());
        return ResponseEntity.ok(response);
    }

    // http://localhost:8080/api/v1/auth/forgot-password
    @PostMapping("/forgot-password")
    public ResponseEntity<String> forgotPassword(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        log.info("POST /api/v1/auth/forgot-password - Password reset requested for email: {}", email);
        try {
            authService.forgotPassword(email);
            log.info("Password reset email sent to: {}", email);
            return ResponseEntity.ok("Password reset link sent to your email");
        } catch (UsernameNotFoundException ex) {
            // Don't reveal if user exists (security best practice)
            log.warn("Password reset requested for non-existent email: {}", email);
            return ResponseEntity.ok("If an account exists, a password reset link has been sent to your email");
        } catch (com.example.gstapp.exception.RateLimitExceededException ex) {
            log.warn("Rate limit exceeded for email: {}", email);
            return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                    .body("Too many password reset requests. Please try again later.");
        } catch (IllegalArgumentException ex) {
            log.warn("Invalid email format: {}", email);
            return ResponseEntity.badRequest().body("Invalid email format");
        } catch (com.example.gstapp.exception.EmailException ex) {
            log.error("Email sending failed: {}", ex.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Failed to send password reset email. Please try again later.");
        }
    }

    // http://localhost:8080/api/v1/auth/reset-password
    // Reset password endpoint
    @PostMapping("/reset-password")
    public ResponseEntity<String> resetPassword(@RequestBody Map<String, String> request) {
        String token = request.get("token");
        log.info("POST /api/v1/auth/reset-password - Password reset attempt with token");
        try {
            authService.resetPassword(token, request.get("newPassword"));
            log.info("Password reset successfully");
            return ResponseEntity.ok("Password has been reset successfully");
        } catch (IllegalArgumentException ex) {
            log.warn("Password reset failed: {}", ex.getMessage());
            throw ex;
        }
    }

    // Validate reset token endpoint (for page-load check)
    // http://localhost:8080/api/v1/auth/validate-reset-token
    @GetMapping("/validate-reset-token")
    public ResponseEntity<String> validateResetToken(@RequestParam("token") String token) {
        log.debug("GET /api/v1/auth/validate-reset-token - Validating reset token");
        authService.validateResetToken(token);
        log.debug("Reset token is valid");
        return ResponseEntity.ok("Token is valid");
    }

    // Get user details by ID
    // http://localhost:8080/api/v1/auth/user/id/{id}
    @GetMapping("/user/id/{id}")
    public ResponseEntity<?> getUserById(@PathVariable Long id) {
        log.info("GET /api/v1/auth/user/id/{} - Fetching user details", id);
        try {
            User user = authService.getUserById(id);
            log.debug("User found with id: {}", id);
            return ResponseEntity.ok(user);
        } catch (UsernameNotFoundException ex) {
            log.warn("User not found with id: {}", id);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        }
    }

    // Get user details by username
    // http://localhost:8080/api/v1/auth/user/{username}
    @GetMapping("/user/{username}")
    public ResponseEntity<?> getUserByUsername(@PathVariable String username) {
        log.info("GET /api/v1/auth/user/{} - Fetching user details", username);
        try {
            User user = authService.getUserByUsername(username);
            log.debug("User found: {}", username);
            return ResponseEntity.ok(user);
        } catch (UsernameNotFoundException ex) {
            log.warn("User not found: {}", username);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        }
    }

    // Update user details
    // http://localhost:8080/api/v1/auth/user/{username}
    @PutMapping("/user/{username}")
    public ResponseEntity<?> updateUser(@PathVariable String username, @RequestBody Map<String, String> updates) {
        log.info("PUT /api/v1/auth/user/{} - Updating user details", username);

        // Authorization check: user can only update their own profile
        String currentUsername = securityService.getCurrentUsername();
        if (!currentUsername.equals(username)) {
            log.warn("User {} attempted to update profile of user {}", currentUsername, username);
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("You can only update your own profile");
        }

        try {
            UpdateResponseDto updatedUser = authService.updateUser(username, updates);
            log.info("User updated successfully: {}", username);
            return ResponseEntity.ok(updatedUser);
        } catch (UsernameNotFoundException ex) {
            log.warn("User not found for update: {}", username);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        } catch (IllegalArgumentException ex) {
            log.error("Invalid argument while updating user {}: {}", username, ex.getMessage());
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    // Update username
    // http://localhost:8080/api/v1/auth/user/update-username
    @PutMapping("/user/update-username")
    public ResponseEntity<?> updateUsername(@RequestBody Map<String, String> request) {
        String currentUsername = securityService.getCurrentUsername();
        String newUsername = request.get("newUsername");

        log.info("PUT /api/v1/auth/user/update-username - Request to change username from '{}' to '{}'",
                currentUsername, newUsername);

        try {
            Map<String, String> response = authService.updateUsername(currentUsername, newUsername);
            return ResponseEntity.ok(response);
        } catch (UsernameNotFoundException ex) {
            log.warn("User not found for update: {}", currentUsername);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found");
        } catch (com.example.gstapp.exception.BusinessRuleException
                | com.example.gstapp.exception.ValidationException ex) {
            log.warn("Username update failed: {}", ex.getMessage());
            return ResponseEntity.badRequest().body(ex.getMessage());
        } catch (Exception ex) {
            log.error("Unexpected error during username update", ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("An error occurred while updating username");
        }
    }

    // Update password
    // http://localhost:9090/api/v1/auth/user/update-password
    @PutMapping("/user/update-password")
    public ResponseEntity<?> updatePassword(@RequestBody Map<String, String> request) {
        String currentUsername = securityService.getCurrentUsername();
        String currentPassword = request.get("currentPassword");
        String newPassword = request.get("newPassword");
        String confirmPassword = request.get("confirmPassword");

        log.info("PUT /api/v1/auth/user/update-password - Password change request for user: {}", currentUsername);

        try {
            authService.updatePassword(currentUsername, currentPassword, newPassword, confirmPassword);
            return ResponseEntity.ok(Map.of("message", "Password updated successfully"));
        } catch (UsernameNotFoundException ex) {
            log.warn("User not found for password update: {}", currentUsername);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ex.getMessage());
        } catch (com.example.gstapp.exception.BusinessRuleException
                | com.example.gstapp.exception.ValidationException ex) {
            log.warn("Password update failed for user {}: {}", currentUsername, ex.getMessage());
            return ResponseEntity.badRequest().body(ex.getMessage());
        } catch (Exception ex) {
            log.error("Unexpected error during password update for user: {}", currentUsername, ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("An error occurred while updating password");
        }
    }

    // Update email
    // http://localhost:9090/api/v1/auth/user/update-email
    @PutMapping("/user/update-email")
    public ResponseEntity<?> updateEmail(@RequestBody Map<String, String> request) {
        String currentUsername = securityService.getCurrentUsername();
        String newEmail = request.get("newEmail");

        log.info("PUT /api/v1/auth/user/update-email - Email change request for user: {}", currentUsername);

        try {
            authService.updateEmail(currentUsername, newEmail);
            return ResponseEntity.ok(Map.of("message", "Email updated successfully"));
        } catch (UsernameNotFoundException ex) {
            log.warn("User not found for email update: {}", currentUsername);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ex.getMessage());
        } catch (com.example.gstapp.exception.BusinessRuleException
                | com.example.gstapp.exception.ValidationException ex) {
            log.warn("Email update failed for user {}: {}", currentUsername, ex.getMessage());
            return ResponseEntity.badRequest().body(ex.getMessage());
        } catch (Exception ex) {
            log.error("Unexpected error during email update for user: {}", currentUsername, ex);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("An error occurred while updating email");
        }
    }

    // Validate JWT token endpoint
    // http://localhost:8080/api/v1/auth/validate
    @GetMapping("/validate")
    public ResponseEntity<String> validateToken() {
        log.debug("GET /api/v1/auth/validate - Validating JWT token");
        // If the request reaches here, it means the JWT token is valid
        // (because JwtFilter would have rejected invalid tokens)
        return ResponseEntity.ok("Token is valid");
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<String> resendOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        log.info("POST /api/v1/auth/resend-otp - Resending OTP to email: {}", email);
        try {
            authService.resendOtp(email);
            log.info("OTP resent successfully to: {}", email);
            return ResponseEntity.ok("OTP resent successfully to your email");
        } catch (UsernameNotFoundException ex) {
            log.warn("OTP resend requested for non-existent email: {}", email);
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("User not found with this email");
        }
    }

    @PostMapping("/validate-otp")
    public ResponseEntity<?> validateOtp(@RequestBody Map<String, String> request) {
        String email = request.get("email");
        String otp = request.get("otp");
        log.info("POST /api/v1/auth/validate-otp - Validating OTP for email: {}", email);
        AuthResponseDTO isValid = authService.varifyOtp(email, otp);
        if (isValid != null) {
            log.info("OTP validated successfully for email: {}", email);
            return ResponseEntity.ok(isValid);
        } else {
            log.warn("Invalid OTP attempt for email: {}", email);
            return ResponseEntity.status(HttpStatus.BAD_REQUEST).body("Invalid OTP");
        }
    }

}
