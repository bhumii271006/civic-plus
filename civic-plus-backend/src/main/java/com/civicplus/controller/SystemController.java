package com.civicplus.controller;

import com.civicplus.dto.ApiResponse;
import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class SystemController {

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, Object>>> health() {
        return ResponseEntity.ok(ApiResponse.ok("Civic Plus API is running.", Map.of(
                "status", "UP",
                "timestamp", Instant.now().toString()
        )));
    }

    @GetMapping("/csrf")
    public ResponseEntity<ApiResponse<Map<String, String>>> csrfToken(HttpServletRequest request) {
        CsrfToken token = (CsrfToken) request.getAttribute(CsrfToken.class.getName());
        if (token == null) {
            return ResponseEntity.ok(ApiResponse.ok("CSRF token unavailable.", Map.of()));
        }
        return ResponseEntity.ok(ApiResponse.ok("CSRF token issued.", Map.of(
                "token", token.getToken(),
                "headerName", token.getHeaderName()
        )));
    }
}
