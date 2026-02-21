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

    @Value("${DEPLOY_HOST:localhost}")
    private String deployHost;

    @Value("${DEPLOY_PROTOCOL:http}")
    private String deployProtocol;

    @Bean
    public CorsFilter corsFilter() {
        CorsConfiguration cors = new CorsConfiguration();

        // Build dynamic origins based on deployment configuration
        List<String> origins = new ArrayList<>();

        // Add deployment-specific origins
        String baseOrigin = deployProtocol + "://" + deployHost;
        origins.add(baseOrigin);
        origins.add(baseOrigin + ":5173");
        origins.add(baseOrigin + ":9090");
        origins.add(baseOrigin + ":8082");
        origins.add(baseOrigin + ":8000");

        // Add www variant if not localhost
        if (!deployHost.contains("localhost") && !deployHost.matches("\\d+\\.\\d+\\.\\d+\\.\\d+")) {
            origins.add(deployProtocol + "://www." + deployHost);
        }

        // Add localhost variants for development
        origins.addAll(Arrays.asList(
            "http://localhost:5173",
            "http://localhost:8081",
            "http://localhost:9090",
            "http://localhost:8082",
            "http://localhost:19006",
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:19000",
            "http://127.0.0.1:8081",
            "http://127.0.0.1:19006",
            "http://127.0.0.1:5173"
        ));

        // Add frontend base URL from config
        if (frontendBaseUrl != null && !frontendBaseUrl.isBlank()
                && !origins.contains(frontendBaseUrl)) {
            origins.add(frontendBaseUrl);
        }

        cors.setAllowedOrigins(origins);

        cors.setAllowedHeaders(Arrays.asList(
            "Origin", "Content-Type", "Accept", "Authorization",
            "X-Requested-With", "Access-Control-Allow-Origin",
            "Access-Control-Allow-Credentials"
        ));

        cors.setAllowedMethods(Arrays.asList(
            "GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"
        ));

        cors.setAllowCredentials(true);
        cors.setMaxAge(3600L);
        cors.setExposedHeaders(List.of("Authorization"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", cors);

        return new CorsFilter(source);
    }
}
