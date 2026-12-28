package com.civicplus.dto;

import java.time.LocalDateTime;

public record ReportResponse(
        String reportId,
        String reportType,
        String category,
        String categoryLabel,
        String status,
        LocalDateTime createdAt
) {}
