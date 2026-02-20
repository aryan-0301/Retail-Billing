// src/main/java/com/example/gstapp/repository/authentication/UserRepository.java
package com.example.gstapp.repository.authentication;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.example.gstapp.model.authentication.User;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Find user by username
    @Cacheable(value = "users", key = "#username")
    Optional<User> findByUsername(String username);

    // Check if username exists
    boolean existsByUsername(String username);

    // Check if email exists
    boolean existsByEmail(String email);

    // Check if phone number exists
    boolean existsByPhoneNumber(String phoneNumber);

    // Find user by email
    Optional<User> findByEmail(String email);

    List<User> findAllByIsVerifiedAndCreatedAtBefore(boolean isVerified, LocalDateTime createdAtBefore);

    List<User> findAllByKyc_VerifiedAndCreatedAtBefore(boolean verified, LocalDateTime createdAtBefore);

    // Find user by ID with KYC data eagerly fetched
    @org.springframework.data.jpa.repository.Query("SELECT u FROM User u LEFT JOIN FETCH u.kyc WHERE u.id = :id")
    Optional<User> findByIdWithKyc(@org.springframework.data.repository.query.Param("id") Long id);
}
