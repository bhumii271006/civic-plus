package com.civicplus.dto;

import java.time.LocalDateTime;

/**
 * Public-safe summary for recent community reports on the home page.
 * Does not expose citizen personal details.
 */
public record RecentReportDto(
        String reportId,
        String reportType,
        String reportTypeLabel,
        String category,
        String categoryLabel,
        String status,
        LocalDateTime createdAt
) {}
