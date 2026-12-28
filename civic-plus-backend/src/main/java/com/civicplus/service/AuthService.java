package com.civicplus.service;

import com.civicplus.dto.AdminInfoDto;
import com.civicplus.entity.Admin;
import com.civicplus.exception.ResourceNotFoundException;
import com.civicplus.repository.AdminRepository;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final AdminRepository adminRepository;

    public AuthService(AdminRepository adminRepository) {
        this.adminRepository = adminRepository;
    }

    @Transactional(readOnly = true)
    public Admin getAuthenticatedAdmin(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getName() == null) {
            throw new ResourceNotFoundException("Administrator session not found.");
        }
        return adminRepository.findByEmailIgnoreCase(authentication.getName())
                .orElseThrow(() -> new ResourceNotFoundException("Administrator account not found."));
    }

    @Transactional(readOnly = true)
    public AdminInfoDto toDto(Admin admin) {
        return new AdminInfoDto(admin.getId(), admin.getName(), admin.getEmail(), admin.getRole());
    }
}
