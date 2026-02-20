package com.example.gstapp.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.web.filter.CorsFilter;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Configuration
public class CorsConfig {

    @Value("${app.frontend.base-url:http://localhost:5173}")
    private String frontendBaseUrl;

    private static final List<String> STATIC_ORIGINS = Arrays.asList(
            "https://retailbilling.ltd",
            "https://www.retailbilling.ltd",
            "https://api.retailbilling.ltd",
            "https://ai.retailbilling.ltd",
            "http://localhost:5173",
            "http://localhost:8081",
            "http://localhost:19006",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:19000",
            "http://127.0.0.1:8081",
            "http://127.0.0.1:19006",
            "http://127.0.0.1:5173");

    private static final List<String> ALLOWED_HEADERS = Arrays.asList(
            "Origin", "Content-Type", "Accept", "Authorization",
            "X-Requested-With", "Access-Control-Allow-Origin",
            "Access-Control-Allow-Credentials");

    private static final List<String> ALLOWED_METHODS = Arrays.asList(
            "GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH");

    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration cors = new CorsConfiguration();

        // Build origins list: static + dynamic from env var
        List<String> origins = new ArrayList<>(STATIC_ORIGINS);
        if (frontendBaseUrl != null && !frontendBaseUrl.isBlank()
                && !origins.contains(frontendBaseUrl)) {
            origins.add(frontendBaseUrl);
        }
        cors.setAllowedOrigins(origins);

        cors.setAllowedHeaders(ALLOWED_HEADERS);
        cors.setAllowedMethods(ALLOWED_METHODS);
        cors.setAllowCredentials(true);
        cors.setMaxAge(3600L);
        cors.setExposedHeaders(List.of("Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);

        return new CorsFilter(source);
    }
}
