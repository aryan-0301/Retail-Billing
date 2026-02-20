package com.example.gstapp.util;

import com.example.gstapp.model.authentication.User;
import com.example.gstapp.repository.authentication.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class Scheduler {

    private final UserRepository userRepository;

    @Scheduled(cron = "0 0 0 * * *", zone = "Asia/Kolkata")
    public void deleteUnverifiedUsers() {
        LocalDateTime thirtyDaysAgo = LocalDateTime.now().minusDays(30);
        log.debug("Deleting users with unverified KYC older than 30 days from database...");
        List<User> users = userRepository.findAllByKyc_VerifiedAndCreatedAtBefore(false, thirtyDaysAgo);
        userRepository.deleteAll(users);
        log.debug("Deleted KYC-unverified users from database...");
    }

}