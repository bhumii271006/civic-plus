package com.civicplus.util;

import com.civicplus.enums.ReportType;
import com.civicplus.exception.ConflictException;
import com.civicplus.repository.AnimalReportRepository;
import com.civicplus.repository.LocationReportRepository;
import java.security.SecureRandom;
import org.springframework.stereotype.Component;

@Component
public class ReportIdGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int CODE_LENGTH = 8;
    private static final int MAX_ATTEMPTS = 10;

    private final SecureRandom random = new SecureRandom();
    private final AnimalReportRepository animalReportRepository;
    private final LocationReportRepository locationReportRepository;

    public ReportIdGenerator(
            AnimalReportRepository animalReportRepository,
            LocationReportRepository locationReportRepository) {
        this.animalReportRepository = animalReportRepository;
        this.locationReportRepository = locationReportRepository;
    }

    public String generate(ReportType type) {
        String prefix = type == ReportType.ANIMAL ? "CP-ANM-" : "CP-LOC-";
        for (int attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            String candidate = prefix + randomCode();
            if (!animalReportRepository.existsByReportId(candidate)
                    && !locationReportRepository.existsByReportId(candidate)) {
                return candidate;
            }
        }
        throw new ConflictException("Unable to generate a unique report ID. Please try again.");
    }

    private String randomCode() {
        StringBuilder sb = new StringBuilder(CODE_LENGTH);
        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
