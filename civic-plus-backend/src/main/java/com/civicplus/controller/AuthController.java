package com.civicplus.controller;

import com.civicplus.dto.AdminInfoDto;
import com.civicplus.dto.ApiResponse;
import com.civicplus.dto.LoginRequest;
import com.civicplus.entity.Admin;
import com.civicplus.service.AuthService;
import com.civicplus.service.RateLimitService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/admin")
public class AuthController {

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository securityContextRepository;
    private final AuthService authService;
    private final RateLimitService rateLimitService;

    public AuthController(
            AuthenticationManager authenticationManager,
            SecurityContextRepository securityContextRepository,
            AuthService authService,
            RateLimitService rateLimitService) {
        this.authenticationManager = authenticationManager;
        this.securityContextRepository = securityContextRepository;
        this.authService = authService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AdminInfoDto>> login(
            @Valid @RequestBody LoginRequest loginRequest,
            HttpServletRequest request,
            HttpServletResponse response) {

        rateLimitService.checkLimit(
                "login:" + request.getRemoteAddr(),
                10,
                300,
                "Too many login attempts. Please wait 5 minutes before trying again.");

        String email = loginRequest.getEmail().trim().toLowerCase();
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, loginRequest.getPassword()));

        // Mitigate session fixation attacks on login
        HttpSession existingSession = request.getSession(false);
        if (existingSession != null) {
            request.changeSessionId();
        } else {
            request.getSession(true);
        }

        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        securityContextRepository.saveContext(context, request, response);

        Admin admin = authService.getAuthenticatedAdmin(authentication);
        return ResponseEntity.ok(ApiResponse.ok("Signed in successfully.", authService.toDto(admin)));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(HttpServletRequest request, HttpServletResponse response) {
        HttpSession session = request.getSession(false);
        if (session != null) {
            session.invalidate();
        }
        SecurityContextHolder.clearContext();
        return ResponseEntity.ok(new ApiResponse<>(true, "Signed out successfully.", null, null));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AdminInfoDto>> me(Authentication authentication) {
        Admin admin = authService.getAuthenticatedAdmin(authentication);
        return ResponseEntity.ok(ApiResponse.ok("Authenticated administrator.", authService.toDto(admin)));
    }
}
