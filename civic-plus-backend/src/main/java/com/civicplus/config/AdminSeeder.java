package com.civicplus.config;

import com.civicplus.entity.Admin;
import com.civicplus.repository.AdminRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Seeds the initial administrator account from environment variables ONLY
 * when the admins table is empty. Never hardcodes credentials.
 */
@Component
public class AdminSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(AdminSeeder.class);

    private final AdminRepository adminRepository;
    private final PasswordEncoder passwordEncoder;
    private final String seedName;
    private final String seedEmail;
    private final String seedPassword;

    public AdminSeeder(
            AdminRepository adminRepository,
            PasswordEncoder passwordEncoder,
            @Value("${civicplus.admin.seed.name:}") String seedName,
            @Value("${civicplus.admin.seed.email:}") String seedEmail,
            @Value("${civicplus.admin.seed.password:}") String seedPassword) {
        this.adminRepository = adminRepository;
        this.passwordEncoder = passwordEncoder;
        this.seedName = seedName;
        this.seedEmail = seedEmail;
        this.seedPassword = seedPassword;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (adminRepository.count() > 0) {
            return;
        }
        if (seedEmail == null || seedEmail.isBlank() || seedPassword == null || seedPassword.isBlank()) {
            log.warn("No administrator accounts exist yet. Set ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD environment variables to seed the initial admin account.");
            return;
        }
        if (seedPassword.length() < 8) {
            log.warn("ADMIN_PASSWORD must be at least 8 characters long. Skipping initial admin seeding.");
            return;
        }
        if (seedPassword.equalsIgnoreCase("CHANGE_ME_TO_A_STRONG_PASSWORD")) {
            log.warn("ADMIN_PASSWORD is still set to the example placeholder. Skipping initial admin seeding.");
            return;
        }

        Admin admin = new Admin();
        admin.setName((seedName == null || seedName.isBlank()) ? "Civic Plus Admin" : seedName.trim());
        admin.setEmail(seedEmail.trim().toLowerCase());
        admin.setPassword(passwordEncoder.encode(seedPassword));
        admin.setRole("ADMIN");
        adminRepository.save(admin);

        log.info("Seeded initial administrator account for email: {}", admin.getEmail());
    }
}
