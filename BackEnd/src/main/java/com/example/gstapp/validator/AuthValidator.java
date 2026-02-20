package com.example.gstapp.validator;

import com.example.gstapp.dto.authentication.RegisterRequestDTO;
import com.example.gstapp.exception.BusinessRuleException;
import com.example.gstapp.exception.ValidationException;
import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.regex.Pattern;

import static com.example.gstapp.util.constants.ExceptionMessageConstants.*;

@Component
@RequiredArgsConstructor
public class AuthValidator {

    private final UserRepository userRepository;

    // Regex patterns for validation
    private static final String EMAIL_REGEX = "^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+$";
    private static final String SPECIAL_CHARS = ".*[!@#$%^&*()].*";
    private static final String DIGITS = ".*[0-9].*";
    private static final String UPPERCASE = ".*[A-Z].*";

    /**
     * Validates business rules that DTO annotations cannot catch.
     * 1. Database Uniqueness (Username/Email collision)
     * 2. Complex Password Complexity
     */
    public void validateRegisterRequest(RegisterRequestDTO request) {

        if (request == null)
            throw new ValidationException(NULL_REGISTER_REQUEST);

        // 2. Check Database Uniqueness
        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BusinessRuleException(USERNAME_TAKEN);
        }
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BusinessRuleException(EMAIL_TAKEN);
        }
        // 2.1 Check Phone Number Uniqueness
        if (request.getPhoneNumber() != null && userRepository.existsByPhoneNumber(request.getPhoneNumber())) {
            throw new BusinessRuleException(PHONE_TAKEN);
        }

        // 3. Check Password Complexity
        validatePasswordComplexity(request.getPassword());
    }

    /**
     * Validates specific update fields (specifically Email collisions).
     */
    public void validateUserUpdates(User currentUser, Map<String, String> updates) {
        if (updates.containsKey("email")) {
            String newEmail = updates.get("email");
            if (newEmail != null && !newEmail.trim().isEmpty()) {
                validateEmailFormat(newEmail);

                // Check if email exists AND belongs to a DIFFERENT user
                userRepository.findByEmail(newEmail)
                        .ifPresent(existingUser -> {
                            if (!existingUser.getId().equals(currentUser.getId())) {
                                throw new BusinessRuleException(EMAIL_TAKEN);
                            }
                        });
            }
        }

        if (updates.containsKey("phoneNumber")) {
            String newPhone = updates.get("phoneNumber");
            if (newPhone != null && !newPhone.trim().isEmpty()) {
                newPhone = newPhone.trim();
                // Check if phone exists AND belongs to a DIFFERENT user
                if (userRepository.existsByPhoneNumber(newPhone)) {
                    // We need to check if it belongs to someone else
                    // However, existsByPhoneNumber doesn't return the user.
                    // IMPORTANT: We need to find the user by phone number to check ID match.
                    // But strictly speaking, existsByPhoneNumber is faster.
                    // Let's rely on finding by repository or just fail if it exists?
                    // Wait, if I am updating MY OWN phone number to the SAME number, it should be
                    // fine.
                    // So I need a way to check WHO owns that phone number.
                    // Strategy: Since I don't have findByPhoneNumber exposed in Repo yet (I only
                    // added existsByPhoneNumber),
                    // I should probably switch existsByPhoneNumber to findByPhoneNumber in Repo or
                    // just use exists for now and assume if it exists it might be taken.
                    // BUT, if the user sends their CURRENT phone number, it will exist.
                    // So I must handle that case.
                    // Let's modify the Repo to return Optional<User> for phone number first?
                    // Or, I can check: if (currentUser.getPhoneNumber().equals(newPhone)) return;
                    // // No change

                    if (!newPhone.equals(currentUser.getPhoneNumber())) {
                        if (userRepository.existsByPhoneNumber(newPhone)) {
                            throw new BusinessRuleException(PHONE_TAKEN);
                        }
                    }
                }
            }
        }
    }

    // --- Helper Methods ---

    public void validatePasswordComplexity(String password) {
        if (password.length() < 8) {
            throw new ValidationException(PASSWORD_TOO_SHORT);
        }
        if (!password.matches(SPECIAL_CHARS)) {
            throw new ValidationException(PASSWORD_MISSING_SPECIAL);
        }
        if (!password.matches(DIGITS)) {
            throw new ValidationException(PASSWORD_MISSING_DIGIT);
        }
        if (!password.matches(UPPERCASE)) {
            throw new ValidationException(PASSWORD_MISSING_UPPERCASE);
        }
    }

    public void validateEmailFormat(String email) {
        if (email == null || !Pattern.matches(EMAIL_REGEX, email)) {
            throw new ValidationException(INVALID_EMAIL_FORMAT);
        }
    }

}
