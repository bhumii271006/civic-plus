package com.civicplus.dto;

public record PublicStatsResponse(
        long totalReports,
        long pendingReports,
        long inProgressReports,
        long resolvedReports
) {}
