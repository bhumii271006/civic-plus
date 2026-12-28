package com.civicplus.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Public-safe tracking response. Never includes citizen phone, email, or name.
 */
public record TrackingResponse(
        String reportId,
        String reportType,
        String reportTypeLabel,
        String category,
        String categoryLabel,
        String title,
        String description,
        String location,
        String status,
        String statusMessage,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        List<StatusHistoryDto> statusHistory
) {}
