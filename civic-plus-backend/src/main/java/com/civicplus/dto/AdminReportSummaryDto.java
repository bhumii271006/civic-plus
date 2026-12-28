package com.civicplus.dto;

import java.time.LocalDateTime;

public record AdminReportSummaryDto(
        String reportId,
        String citizenName,
        String category,
        String categoryLabel,
        String reportType,
        String reportTypeLabel,
        String title,
        String location,
        String status,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {}
