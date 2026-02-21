package com.example.wallet_service.client;

import com.example.wallet_service.dto.RetailDataDTO;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;

@FeignClient(name = "RetailBillingSystem", url = "${backend.service.url:http://backend:9090}", contextId = "BackEndClient")
public interface BackEndClient {

    @GetMapping("/api/internal/reports/loan-user-kyc/{loanId}")
    RetailDataDTO getLoanUserKycData(
            @PathVariable("loanId") Long loanId,
            @RequestParam("userId") Long userId
    );
}
