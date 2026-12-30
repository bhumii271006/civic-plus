package com.civicplus.dto;

import java.util.List;
import java.util.Map;

public record DashboardStatsResponse(
        long totalReports,
        long animalReports,
        long locationReports,
        long pendingReports,
        long inProgressReports,
        long resolvedReports,
        long rejectedReports,
        long contactMessages,
        long unreadContactMessages,
        Map<String, Long> categoryCounts,
        Map<String, Long> statusCounts,
        List<TrendPoint> monthlyTrend,
        List<AdminReportSummaryDto> recentReports
) {
    public record TrendPoint(String label, long animalCount, long locationCount) {}
}
