package com.example.gstapp.config;


import com.example.gstapp.dto.authentication.udaan.UdaanBalanceResponse;
import com.example.gstapp.dto.authentication.udaan.UdaanRegisterRequest;
import com.example.gstapp.dto.authentication.udaan.UdaanRegisterResponse;
import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.*;

@FeignClient(
        name = "udaan",
        url = "${udaan.api.base-url}"
)
public interface UdaanClient {

    @PostMapping("/admin/users/import-external")
    UdaanRegisterResponse register(@RequestHeader("x-api-key") String apiKey, @RequestBody UdaanRegisterRequest request);

@GetMapping("/wallet/external/earnings")
UdaanBalanceResponse getEarnings(
        @RequestHeader("X-API-Key") String apiKey,
        @RequestParam("userId") String userId
);

}
